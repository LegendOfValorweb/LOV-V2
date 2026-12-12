import type { QuestRewards } from "./schema";

// ── Christmas Event (Winter Festival) ────────────────────────────────────────
// A seasonal, playable event: catch snowflakes, throw snowballs at Krampus,
// open a daily gift, and climb a reward ladder.

export const CHRISTMAS_EVENT_ID = "christmas";
export const CHRISTMAS_EVENT_NAME = "The Winter Festival";

export const SNOWFLAKE_COOLDOWN_MS = 5_000;
export const SNOWBALL_COOLDOWN_MS = 15_000;
export const GIFT_COOLDOWN_MS = 12 * 60 * 60 * 1000;

export const KRAMPUS_BASE_HP = 300_000;
export const KRAMPUS_HP_GROWTH = 1.35;

export type ChristmasMilestone = {
  id: number;
  snowflakes: number;
  title: string;
  rewards: QuestRewards;
};

export const CHRISTMAS_MILESTONES: ChristmasMilestone[] = [
  { id: 1, snowflakes: 10, title: "First Frost", rewards: { gold: 1_500, trainingPoints: 2 } },
  { id: 2, snowflakes: 25, title: "Snowball Adept", rewards: { gold: 3_000, trainingPoints: 4, runes: 1 } },
  { id: 3, snowflakes: 50, title: "Frostbitten Hero", rewards: { gold: 6_000, rubies: 2, trainingPoints: 6 } },
  { id: 4, snowflakes: 100, title: "Winter's Champion", rewards: { gold: 12_000, rubies: 5, runes: 2 } },
  { id: 5, snowflakes: 200, title: "Krampus Bane", rewards: { gold: 25_000, rubies: 10, trainingPoints: 15 } },
  { id: 6, snowflakes: 400, title: "Legend of the North", rewards: { gold: 60_000, rubies: 25, runes: 5, trainingPoints: 30 } },
];

export type ChristmasGift = {
  id: string;
  label: string;
  weight: number;
  snowflakes?: number;
  rewards: QuestRewards;
};

// Weighted gift table — common rewards are frequent, legendary gifts rare.
export const CHRISTMAS_GIFTS: ChristmasGift[] = [
  { id: "coin_purse", label: "Coin Purse", weight: 26, rewards: { gold: 2_000 } },
  { id: "big_coin_purse", label: "Heavy Coin Purse", weight: 16, rewards: { gold: 5_000 } },
  { id: "training_tome", label: "Training Tome", weight: 16, rewards: { trainingPoints: 3 } },
  { id: "soul_satchel", label: "Satchel of Soul Shards", weight: 14, rewards: { soulShards: 5 } },
  { id: "runed_box", label: "Runed Box", weight: 12, rewards: { runes: 1 } },
  { id: "ruby_bundle", label: "Bundle of Rubies", weight: 9, rewards: { rubies: 2 } },
  { id: "snow_cache", label: "Cache of Snowflakes", weight: 5, snowflakes: 25, rewards: {} },
  { id: "legendary_gift", label: "Legendary Gift", weight: 2, snowflakes: 15, rewards: { gold: 10_000, rubies: 3, runes: 1 } },
];

export function rollChristmasGift(random: () => number = Math.random): ChristmasGift {
  const total = CHRISTMAS_GIFTS.reduce((sum, gift) => sum + gift.weight, 0);
  let roll = random() * total;
  for (const gift of CHRISTMAS_GIFTS) {
    roll -= gift.weight;
    if (roll <= 0) return gift;
  }
  return CHRISTMAS_GIFTS[0];
}

export const KRAMPUS_SLAYER_REWARDS: QuestRewards = { gold: 10_000, rubies: 5, runes: 2 };
export const KRAMPUS_SLAYER_SNOWFLAKES = 50;

export function krampusMaxHp(level: number): number {
  return Math.round(KRAMPUS_BASE_HP * Math.pow(KRAMPUS_HP_GROWTH, Math.max(0, level - 1)));
}
