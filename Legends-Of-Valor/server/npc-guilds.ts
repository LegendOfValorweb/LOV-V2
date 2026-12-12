// Rival guilds are run by NPC players, so they play the guild systems the same
// way real guilds do: they clear guild dungeons, work on their guild quests and
// claim and contest zones across the realm. Without this the guild war is empty
// until enough real guilds exist.
import { db } from "./db";
import {
  guilds,
  guildQuests,
  guildQuestContributions,
  zoneConquests,
  GUILD_DUNGEON_TIERS,
  ZONE_DUNGEON_CONFIGS,
  type Guild,
  type GuildBank,
  type GuildBuff,
} from "@shared/schema";
import { storage } from "./storage";
import { isNPCAccount } from "./npc-accounts";
import { and, eq } from "drizzle-orm";

const ZONE_CLAIM_COST = 5000;
// Rival guilds never take the last few zones, so a player guild always has
// somewhere to spend its first 5,000 gold on a claim.
const FREE_ZONE_RESERVE = 4;
const ZONE_IDS = ZONE_DUNGEON_CONFIGS.map((zone) => zone.zoneId);
const GUILD_LEVEL_EXP = 500; // experience per guild level

function guildLevelForExperience(experience: number): number {
  return Math.min(10, 1 + Math.floor(experience / GUILD_LEVEL_EXP));
}

function zoneLabel(zoneId: string): string {
  return zoneId.replace(/_/g, " ");
}

async function runGuildActivity(guild: Guild, now: number): Promise<void> {
  const members = await storage.getGuildMembers(guild.id);
  const buffs: GuildBuff[] = (guild.guildBuffs || []).filter(
    (buff) => new Date(buff.expiresAt).getTime() > now,
  );

  const bank: GuildBank = { ...guild.bank };
  let experience = (guild.experience || 0) + 120 + Math.floor(Math.random() * 180);
  let unityCoins = guild.unityCoins || 0;
  let dungeonsCompleted = guild.dungeonsCompleted || 0;
  let dungeonFloor = guild.dungeonFloor || 1;
  let level = guildLevelForExperience(experience);

  // A guild that has never played starts with a founding treasury, then member
  // taxes and contributions keep the bank growing.
  const foundingTreasury = (guild.experience || 0) === 0 && bank.gold === 0 ? ZONE_CLAIM_COST * 4 : 0;
  bank.gold += foundingTreasury + 400 + Math.floor(Math.random() * 1600);

  // Guild dungeon: clear the deepest unlocked tier that is not on cooldown.
  const clearedTier = [...GUILD_DUNGEON_TIERS].reverse().find(
    (tier) =>
      level >= tier.unlockRequirement.guildLevel &&
      dungeonsCompleted >= tier.unlockRequirement.previousDungeon &&
      !buffs.some((buff) => buff.fromDungeon === tier.tier),
  );
  if (clearedTier && Math.random() < 0.45) {
    bank.gold += clearedTier.rewards.gold;
    bank.soulShards += clearedTier.rewards.shards;
    unityCoins += clearedTier.rewards.unityCoins;
    dungeonsCompleted = Math.max(dungeonsCompleted, clearedTier.tier);
    dungeonFloor = Math.min(100, dungeonFloor + 5);
    experience += 250 * clearedTier.tier;
    level = guildLevelForExperience(experience);
    buffs.push({
      id: `npc_buff_${clearedTier.tier}_${now}`,
      name: clearedTier.buff.name,
      stat: clearedTier.buff.stat,
      bonusPercent: clearedTier.buff.bonusPercent,
      expiresAt: new Date(now + 24 * 60 * 60 * 1000).toISOString(),
      fromDungeon: clearedTier.tier,
    });
  }

  // Guild quests: members chip away at whatever the guild is working on.
  const quests = await db
    .select()
    .from(guildQuests)
    .where(and(eq(guildQuests.guildId, guild.id), eq(guildQuests.status, "active")));

  for (const quest of quests) {
    if (Math.random() > 0.5) continue;

    const amount = Math.max(1, Math.ceil(quest.targetAmount * (0.1 + Math.random() * 0.2)));
    const currentAmount = Math.min(quest.targetAmount, quest.currentAmount + amount);
    const contributorId =
      members[Math.floor(Math.random() * Math.max(1, members.length))]?.accountId ?? guild.masterId;

    await db
      .update(guildQuests)
      .set({
        currentAmount,
        ...(currentAmount >= quest.targetAmount ? { status: "completed" as const } : {}),
      })
      .where(eq(guildQuests.id, quest.id));

    const [existingContribution] = await db
      .select()
      .from(guildQuestContributions)
      .where(
        and(
          eq(guildQuestContributions.questId, quest.id),
          eq(guildQuestContributions.accountId, contributorId),
        ),
      );

    if (existingContribution) {
      await db
        .update(guildQuestContributions)
        .set({ amount: existingContribution.amount + amount, updatedAt: new Date() })
        .where(eq(guildQuestContributions.id, existingContribution.id));
    } else {
      await db
        .insert(guildQuestContributions)
        .values({ questId: quest.id, accountId: contributorId, amount });
    }

    if (currentAmount >= quest.targetAmount) {
      unityCoins += quest.rewardUnityCoins;
      bank.gold += quest.rewardGold;
      experience += quest.rewardGuildExp;
      level = guildLevelForExperience(experience);
      await storage.createActivityFeed({
        type: "guild_quest_completed",
        message: `${guild.name} completed the guild quest "${quest.name}".`,
        metadata: { guildId: guild.id, questId: quest.id },
      });
    }
  }

  // Zone conquest: claim free territory, then contest rival holdings.
  const zoneRows = await db.select().from(zoneConquests);
  const owned = zoneRows.filter((row) => row.guildId === guild.id);
  const freeZones = ZONE_IDS.filter((zoneId) => {
    const row = zoneRows.find((r) => r.zoneId === zoneId);
    return !row || !row.guildId;
  });

  if (freeZones.length > FREE_ZONE_RESERVE && bank.gold >= ZONE_CLAIM_COST && Math.random() < 0.6) {
    const zoneId = freeZones[Math.floor(Math.random() * freeZones.length)];
    const existing = zoneRows.find((row) => row.zoneId === zoneId);

    if (existing) {
      await db
        .update(zoneConquests)
        .set({ guildId: guild.id, conqueredAt: new Date(), defensePoints: 100 })
        .where(eq(zoneConquests.zoneId, zoneId));
    } else {
      await db
        .insert(zoneConquests)
        .values({ zoneId, guildId: guild.id, taxRate: 5, defensePoints: 100 })
        .onConflictDoNothing();
    }

    bank.gold -= ZONE_CLAIM_COST;
    await storage.createActivityFeed({
      type: "zone_claim",
      message: `${guild.name} claimed ${zoneLabel(zoneId)}.`,
      metadata: { zoneId, guildId: guild.id },
    });
  } else if (owned.length > 0) {
    const rivals = zoneRows.filter((row) => row.guildId && row.guildId !== guild.id);

    if (rivals.length > 0 && Math.random() < 0.5) {
      const target = rivals[Math.floor(Math.random() * rivals.length)];
      const defense = (target.defensePoints || 100) - 10;

      if (defense <= 0) {
        await db
          .update(zoneConquests)
          .set({ guildId: guild.id, defensePoints: 100, conqueredAt: new Date() })
          .where(eq(zoneConquests.zoneId, target.zoneId));
        await storage.createActivityFeed({
          type: "zone_conquered",
          message: `${guild.name} seized ${zoneLabel(target.zoneId)}!`,
          metadata: { zoneId: target.zoneId, guildId: guild.id },
        });
      } else {
        await db
          .update(zoneConquests)
          .set({ defensePoints: defense })
          .where(eq(zoneConquests.zoneId, target.zoneId));
      }
    } else if (Math.random() < 0.2) {
      // Shore up a zone that has been worn down, but only part way: a zone the
      // player has pushed low stays close to falling.
      const weak = owned.find((row) => (row.defensePoints ?? 100) < 60);
      if (weak) {
        await db
          .update(zoneConquests)
          .set({ defensePoints: Math.min(60, (weak.defensePoints ?? 100) + 10) })
          .where(eq(zoneConquests.zoneId, weak.zoneId));
      }
    }
  }

  await db
    .update(guilds)
    .set({
      bank,
      experience,
      level,
      unityCoins,
      dungeonsCompleted,
      dungeonFloor,
      guildBuffs: buffs,
    })
    .where(eq(guilds.id, guild.id));
}

/** Let a few rival guilds play a turn of guild content. */
export async function runNpcGuildActivity(): Promise<void> {
  const [allGuilds, allAccounts] = await Promise.all([
    storage.getAllGuilds(),
    storage.getAllAccounts(),
  ]);
  if (allGuilds.length === 0) return;

  const npcIds = new Set(
    allAccounts.filter((account) => isNPCAccount(account.username)).map((account) => account.id),
  );
  const npcGuilds = allGuilds.filter((guild) => npcIds.has(guild.masterId));
  if (npcGuilds.length === 0) return;

  const now = Date.now();

  for (const guild of npcGuilds) {
    try {
      await runGuildActivity(guild, now);
    } catch (error) {
      console.error(`[NPC Guilds] ${guild.name} activity failed:`, error);
    }
  }
}

let npcGuildInterval: NodeJS.Timeout | null = null;

export function startNpcGuildActivityLoop() {
  if (npcGuildInterval) return;

  const tick = () => {
    runNpcGuildActivity().catch((error) => {
      console.error("[NPC Guilds] Activity error:", error);
    });
  };

  npcGuildInterval = setInterval(tick, 2 * 60 * 1000); // Every 2 minutes
  tick();

  console.log("[NPC Guilds] Started rival guild activity loop");
}
