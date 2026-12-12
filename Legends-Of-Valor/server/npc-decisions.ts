// Rivals are not scripted dummies. When a player challenges one to a duel or
// offers one a place in their guild, the rival weighs the offer the way a real
// player would and answers for itself instead of always saying yes.
import { storage } from "./storage";
import { isNPCAccount, getNpcProfile } from "./npc-accounts";

export type NpcAnswerStatus = "accepted" | "declined";

export type NpcAnswer = {
  status: NpcAnswerStatus;
  npcName: string;
  /** In-character line the player sees with the answer. */
  line: string;
};

/** Total combat power of an account (same sum the ladder uses). */
function powerOf(account: { stats?: unknown }): number {
  const stats = (account.stats as Record<string, number> | null) ?? {};
  return (
    (stats.Str ?? 10) + (stats.Def ?? 10) + (stats.Spd ?? 10) + (stats.Int ?? 10) + (stats.Luck ?? 10)
  );
}

/**
 * A challenged rival decides whether the duel is worth its time. Returns null
 * when the challenge is not a pending one aimed at a rival.
 */
export async function npcAnswerChallenge(challengeId: string): Promise<NpcAnswer | null> {
  const challenge = await storage.getChallenge(challengeId);
  if (!challenge || challenge.status !== "pending") return null;

  const challenged = await storage.getAccount(challenge.challengedId);
  if (!challenged || !isNPCAccount(challenged.username)) return null;

  const challenger = await storage.getAccount(challenge.challengerId);
  if (!challenger) return null;

  const profile = getNpcProfile(challenged.username);
  const rivalPower = powerOf(challenged);
  const challengerPower = powerOf(challenger);

  // A rival skips a challenger who is nowhere near their level, and every rival
  // is sometimes simply busy with its own climb.
  const tooWeak = challengerPower < rivalPower * 0.55;
  const busy = !tooWeak && Math.random() < 0.15;

  if (tooWeak || busy) {
    await storage.updateChallengeStatus(challenge.id, "declined");
    return {
      status: "declined",
      npcName: challenged.username,
      line: tooWeak
        ? "Come back when you can actually push me."
        : "Not now — I'm in the middle of something.",
    };
  }

  await storage.updateChallengeStatus(challenge.id, "accepted", new Date());
  return { status: "accepted", npcName: challenged.username, line: profile.taunt };
}

/**
 * An invited rival decides whether to leave its current guild for the player's.
 * Returns null when the invite is gone or was not sent to a rival.
 */
export async function npcAnswerGuildInvite(inviteId: string): Promise<NpcAnswer | null> {
  const invite = await storage.getGuildInvite(inviteId);
  if (!invite) return null;

  const npc = await storage.getAccount(invite.accountId);
  if (!npc || !isNPCAccount(npc.username)) return null;

  const guild = await storage.getGuild(invite.guildId);
  if (!guild) {
    await storage.deleteGuildInvite(invite.id);
    return null;
  }

  // A rival that runs its own guild never walks away from it.
  const guilds = await storage.getAllGuilds();
  if (guilds.some((g) => g.masterId === npc.id)) {
    await storage.deleteGuildInvite(invite.id);
    return {
      status: "declined",
      npcName: npc.username,
      line: "I run my own guild. Ask me again when I don't.",
    };
  }

  const membership = await storage.getGuildMember(npc.id);
  const currentGuild = membership ? await storage.getGuild(membership.guildId) : null;

  // Rivals do not leave a guild that is clearly doing better than the offer,
  // and even a good offer is sometimes not the right moment.
  const betterHome = !!currentGuild && currentGuild.level > guild.level + 5;
  const notInterested = Math.random() < 0.25;

  if (betterHome || notInterested) {
    await storage.deleteGuildInvite(invite.id);
    return {
      status: "declined",
      npcName: npc.username,
      line: betterHome
        ? `${currentGuild!.name} is doing better than that. Not interested.`
        : "Appreciate the offer, but I'm staying put.",
    };
  }

  const members = await storage.getGuildMembers(guild.id);
  if (members.length >= 2 + (guild.level || 1) * 3) {
    await storage.deleteGuildInvite(invite.id);
    return { status: "declined", npcName: npc.username, line: "Your roster is full anyway." };
  }

  if (membership) await storage.removeGuildMember(npc.id);
  await storage.addGuildMember({ guildId: guild.id, accountId: npc.id });
  await storage.deleteGuildInvite(invite.id);

  // The rival picked a home, so every other standing offer is moot.
  for (const other of await storage.getGuildInvitesByAccount(npc.id)) {
    await storage.deleteGuildInvite(other.id);
  }

  await storage.createActivityFeed({
    type: "guild_recruit",
    message: `${npc.username} left the rival guilds and joined ${guild.name}.`,
    metadata: { guildId: guild.id, accountId: npc.id },
  });

  return {
    status: "accepted",
    npcName: npc.username,
    line: `${guild.name}? Sure — I'll fight with you.`,
  };
}
