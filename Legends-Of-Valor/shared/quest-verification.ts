// ─── Quest completion verification ────────────────────────────────────────────
// Quests are written by admins as free text, so the server cannot know an
// objective directly. Instead it reads the quest's own wording and checks the
// matching persisted player state (rank, tower floor, gold, wins, pets, guild,
// prestige…). A player may only ask for a payout when every check the engine
// recognises passes, and the admin sees that same evidence before approving.
// ──────────────────────────────────────────────────────────────────────────────

import { playerRanks } from "./schema";

export interface QuestVerificationSnapshot {
  rank: string;
  gold: number;
  wins: number;
  npcFloor: number;
  npcLevel: number;
  pets: number;
  birds: number;
  guildMember: boolean;
  heritageCount: number;
  trainingPoints: number;
  soulShards: number;
  focusedShards: number;
  rubies: number;
  runes: number;
  fishCaught: number;
  itemsCrafted: number;
  skills: number;
  valorTokens: number;
}

export interface QuestCheck {
  label: string;
  met: boolean;
  detail: string;
}

export interface QuestVerification {
  verified: boolean;
  checks: QuestCheck[];
  /** False when the objective could not be read from the quest text at all. */
  objectiveRecognised: boolean;
}

const NUMBER_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, fifty: 50, hundred: 100,
  thousand: 1_000, million: 1_000_000,
};

function toNumber(raw: string): number | null {
  const cleaned = raw.replace(/,/g, "").trim().toLowerCase();
  if (/^\d+$/.test(cleaned)) return Number(cleaned);
  return NUMBER_WORDS[cleaned] ?? null;
}

function rankIndex(rank: string | undefined | null): number {
  const idx = playerRanks.indexOf((rank || "Novice") as (typeof playerRanks)[number]);
  return idx < 0 ? 0 : idx;
}

const fmt = (n: number) => n.toLocaleString("en-US");

/**
 * Verify a quest's objective against persisted player state.
 * Checks are additive: every recognised objective must pass.
 */
export function verifyQuestCompletion(
  quest: { title: string; description: string },
  snapshot: QuestVerificationSnapshot,
): QuestVerification {
  const text = `${quest.title}. ${quest.description}`;
  const checks: QuestCheck[] = [];

  // ── Rank milestones: "Reach the Apprentice rank" ───────────────────────────
  const rankMatch = text.match(/reach (?:the )?([A-Za-z][A-Za-z ]*?) rank/i);
  if (rankMatch) {
    const wanted = rankMatch[1].trim();
    const wantedIdx = playerRanks.findIndex((r) => r.toLowerCase() === wanted.toLowerCase());
    if (wantedIdx >= 0) {
      const currentIdx = rankIndex(snapshot.rank);
      checks.push({
        label: `Reach the ${playerRanks[wantedIdx]} rank`,
        met: currentIdx >= wantedIdx,
        detail: `Current rank: ${snapshot.rank}`,
      });
    }
  }

  // ── Tower floors: "Reach floor 5 of the Mystic Tower" ──────────────────────
  const floorMatch = text.match(/reach floor (\d+)/i);
  if (floorMatch) {
    const wanted = Number(floorMatch[1]);
    checks.push({
      label: `Reach tower floor ${wanted}`,
      met: snapshot.npcFloor >= wanted,
      detail: `Current floor: ${snapshot.npcFloor}`,
    });
  }

  // ── Tower levels: "Reach level 20 in the tower" ────────────────────────────
  const levelMatch = text.match(/reach level (\d+)/i);
  if (levelMatch) {
    const wanted = Number(levelMatch[1]);
    checks.push({
      label: `Reach tower level ${wanted}`,
      met: snapshot.npcLevel >= wanted,
      detail: `Current level: ${snapshot.npcLevel}`,
    });
  }

  // ── Gold holdings: "hold 1,000,000 gold" ───────────────────────────────────
  const goldMatch = text.match(/hold (?:at least )?([\d,]+) gold/i) || text.match(/([\d,]+) gold/i);
  if (goldMatch) {
    const wanted = toNumber(goldMatch[1]);
    if (wanted !== null) {
      checks.push({
        label: `Hold ${fmt(wanted)} gold`,
        met: snapshot.gold >= wanted,
        detail: `Current gold: ${fmt(snapshot.gold)}`,
      });
    }
  }

  // ── Prestige cycle ─────────────────────────────────────────────────────────
  if (/prestige/i.test(text)) {
    checks.push({
      label: "Complete a prestige cycle",
      met: snapshot.heritageCount >= 1,
      detail: `Prestiges completed: ${snapshot.heritageCount}`,
    });
  }

  // ── Wins: "Win five battles" ───────────────────────────────────────────────
  const winMatch = text.match(/win ([\d,]+|[a-z]+) (?:more )?(?:battles|fights|victories|duels)/i);
  if (winMatch) {
    const wanted = toNumber(winMatch[1]) ?? 1;
    checks.push({
      label: `Win ${fmt(wanted)} battle${wanted === 1 ? "" : "s"}`,
      met: snapshot.wins >= wanted,
      detail: `Battles won: ${fmt(snapshot.wins)}`,
    });
  } else if (/win your first battle/i.test(text)) {
    checks.push({
      label: "Win your first battle",
      met: snapshot.wins >= 1,
      detail: `Battles won: ${fmt(snapshot.wins)}`,
    });
  }

  // ── Fishing ────────────────────────────────────────────────────────────────
  if (/catch .*fish|your first fish|fishing/i.test(text)) {
    checks.push({
      label: "Catch a fish",
      met: snapshot.fishCaught >= 1,
      detail: `Fish caught: ${fmt(snapshot.fishCaught)}`,
    });
  }

  // ── Pets ───────────────────────────────────────────────────────────────────
  if (/adopt a pet|hatch|pet companion|set it as your companion/i.test(text)) {
    checks.push({
      label: "Own a pet",
      met: snapshot.pets >= 1,
      detail: `Pets owned: ${snapshot.pets}`,
    });
  }

  // ── Guild ──────────────────────────────────────────────────────────────────
  if (/join an existing guild|found your own|guild hall|join a guild/i.test(text)) {
    checks.push({
      label: "Be a member of a guild",
      met: snapshot.guildMember,
      detail: snapshot.guildMember ? "Guild membership active" : "Not in a guild",
    });
  }

  // ── Crafting ───────────────────────────────────────────────────────────────
  if (/craft your first item|craft (?:an|a) item|crafting/i.test(text)) {
    checks.push({
      label: "Craft an item",
      met: snapshot.itemsCrafted >= 1,
      detail: `Items crafted: ${fmt(snapshot.itemsCrafted)}`,
    });
  }

  // ── "One million of everything" capstone ───────────────────────────────────
  if (/one million of everything/i.test(text)) {
    const pools: Array<[string, number]> = [
      ["Gold", snapshot.gold],
      ["Soul Shards", snapshot.soulShards],
      ["Focused Shards", snapshot.focusedShards],
      ["Training Points", snapshot.trainingPoints],
      ["Runes", snapshot.runes],
    ];
    for (const [name, value] of pools) {
      checks.push({
        label: `Hold 1,000,000 ${name}`,
        met: value >= 1_000_000,
        detail: `Current ${name}: ${fmt(value)}`,
      });
    }
  }

  // ── Fallback: no readable objective ────────────────────────────────────────
  if (checks.length === 0) {
    const activity =
      snapshot.wins + snapshot.fishCaught + snapshot.itemsCrafted + snapshot.pets +
      snapshot.birds + snapshot.heritageCount + (snapshot.guildMember ? 1 : 0) + snapshot.skills;
    return {
      verified: activity > 0,
      objectiveRecognised: false,
      checks: [{
        label: "Recorded progress in a tracked system",
        met: activity > 0,
        detail: activity > 0
          ? `${fmt(activity)} recorded achievements across battles, pets, fishing, crafting, guild and skills`
          : "No recorded progress yet — play the objective, then request again",
      }],
    };
  }

  return {
    verified: checks.every((check) => check.met),
    objectiveRecognised: true,
    checks,
  };
}
