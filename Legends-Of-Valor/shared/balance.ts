// ─── Legends of Valor — canonical balance curve ───────────────────────────────
// ONE source of truth for progression math. Import from here instead of
// hard-coding numbers in routes, combat engines or client pages, so that the
// tower, rewards, buildings and ranks all move along the same curve.
//
// "level" everywhere in this file means the player's GLOBAL level, i.e.
// (npcFloor - 1) * 100 + npcLevel. Use playerLevel() to derive it.
//
// How the pieces fit together
// ───────────────────────────
// • A tower victory at global level L grants 10·L training points.
// • Training a stat costs a flat 10 TP per point (train-stat / item boosts).
// • A player who wins every level and spends every point on stats therefore
//   holds ~0.5·L² total power — that is expectedPlayerPower(L).
// • NPCs are defined as a fixed FRACTION of that reference, so difficulty stays
//   roughly constant at every level instead of exploding exponentially.
//   Keep training and you keep pace; stop and the tower outgrows you.
// ──────────────────────────────────────────────────────────────────────────────

import { RANK_STAT_BONUS_PCT } from "./power-calc";

export const LEVELS_PER_FLOOR = 100;
export const MAX_TOWER_FLOOR = 1000;
/** Floors above this follow the extended star-rank curve (up to TOWER_TOP_POWER). */
export const BASE_TOWER_FLOORS = 50;
/** Last floor of the original tower; the Tower of Ascension rises above it. */
export const BASE_TOWER_TOP_FLOOR = 100;
/** Power of the original tower's final guardian (floor 100, level 100). */
export const TOWER_TOP_POWER = 1_000_000_000_000;
/** From this floor upward every level is a boss fight with its own skill. */
export const TOWER_BOSS_ONLY_START_FLOOR = 501;
/** On the Ascension's stat-check floors (101-500) every Nth floor ends in a boss. */
export const TOWER_BOSS_EVERY_N_FLOORS = 10;
/** Power of the Tower of Ascension's final guardian (floor 1000, level 100). */
export const TOWER_ASCENSION_TOP_POWER = 1_000_000_000_000_000_000;

// Rank stat bonuses in rank-index order (Novice → Mythical Legend).
const RANK_BONUS_BY_INDEX = Object.values(RANK_STAT_BONUS_PCT);

// ─── Level / XP ───────────────────────────────────────────────────────────────
export function playerLevel(account: { npcFloor?: number | null; npcLevel?: number | null }): number {
  const floor = Math.max(1, account.npcFloor ?? 1);
  const level = Math.max(1, account.npcLevel ?? 1);
  return (floor - 1) * LEVELS_PER_FLOOR + level;
}

/** XP needed to go from `level` to `level + 1`. */
export function xpToNext(level: number): number {
  return Math.round(80 * Math.pow(Math.max(1, level), 1.5));
}

/** Cumulative XP required to reach `level` (level 1 = 0). */
export function totalXpToLevel(level: number): number {
  let total = 0;
  for (let l = 1; l < Math.max(1, level); l++) total += xpToNext(l);
  return total;
}

// ─── Player reference curve ───────────────────────────────────────────────────
// Total stats a player holds if they win every tower level up to `level` and
// spend every training point on stats (10 TP per point).
export function expectedPlayerPower(level: number): number {
  const l = Math.max(1, level);
  return Math.round(50 + 0.5 * l * l);
}

/** Reference HP for a balanced build (Def = power / 5 → 5·Def = power). */
export function expectedPlayerHP(level: number): number {
  return Math.round(100 + expectedPlayerPower(level));
}

// ─── Tower scaling ────────────────────────────────────────────────────────────
// NPC total power as a fraction of the reference player at the same global level.
// The reference includes the rank stat bonus the player is expected to hold at
// that floor, so ranking up keeps pace with the tower instead of trivialising it.
// Tuned by simulation: a fully-trained player wins ~70-80% of mob fights and
// ~60-75% of guardians; gear, pets and spells push those higher.
export const NPC_MOB_POWER_RATIO = 0.82;
export const NPC_BOSS_POWER_RATIO = 0.86;

/** Stat multiplier from the rank a player is expected to hold at `level`. */
export function expectedRankMultiplier(level: number): number {
  const pct = RANK_BONUS_BY_INDEX[expectedRankIndex(level)] ?? 0;
  return 1 + pct / 100;
}

// ─── Extended tower (floors 51-100) ───────────────────────────────────────────
// The first 50 floors keep the quadratic reference curve. Above floor 50 the
// tower compounds instead: every floor multiplies NPC power by a fixed step so
// the final guardian (floor 100, level 100) sits at exactly TOWER_TOP_POWER
// (one trillion). Players keep pace through star ranks, whose stat bonus also
// compounds, so the last floors stay winnable but never trivial.
const BASE_TOWER_LEVEL = BASE_TOWER_FLOORS * LEVELS_PER_FLOOR;

// Resolved on first use: the rank ladder constants below are initialised after
// this block, so computing them at module load would read them too early.
let extendedCurve: { basePower: number; growth: number } | null = null;
function getExtendedCurve(): { basePower: number; growth: number } {
  if (!extendedCurve) {
    const basePower = expectedPlayerPower(BASE_TOWER_LEVEL) * expectedRankMultiplier(BASE_TOWER_LEVEL);
    extendedCurve = {
      basePower,
      growth: Math.pow(
        TOWER_TOP_POWER / (basePower * NPC_BOSS_POWER_RATIO),
        1 / (BASE_TOWER_TOP_FLOOR - BASE_TOWER_FLOORS),
      ),
    };
  }
  return extendedCurve;
}

/** Multiplier applied to the floor-50 reference for a level above floor 50. */
export function extendedTowerMultiplier(level: number): number {
  const floorsAbove = Math.max(0, level / LEVELS_PER_FLOOR - BASE_TOWER_FLOORS);
  return Math.pow(getExtendedCurve().growth, floorsAbove);
}

// ─── Tower of Ascension (floors 101-1000) ────────────────────────────────────
// Above the original tower the curve keeps compounding from TOWER_TOP_POWER up
// to TOWER_ASCENSION_TOP_POWER (one quintillion) on floor 1000, so the top of
// the Ascension stays a real climb for builds that already sit at a trillion.
let ascensionGrowth: number | null = null;
function getAscensionGrowth(): number {
  if (ascensionGrowth === null) {
    ascensionGrowth = Math.pow(
      TOWER_ASCENSION_TOP_POWER / TOWER_TOP_POWER,
      1 / (MAX_TOWER_FLOOR - BASE_TOWER_TOP_FLOOR),
    );
  }
  return ascensionGrowth;
}

/** Multiplier applied to the floor-100 reference for a level above floor 100. */
export function ascensionTowerMultiplier(level: number): number {
  const floorsAbove = Math.max(0, level / LEVELS_PER_FLOOR - BASE_TOWER_TOP_FLOOR);
  return Math.pow(getAscensionGrowth(), floorsAbove);
}

/** Boss cadence: one guardian on floors 1-100, every 10th Ascension floor
 *  below 501, then a boss on every level of floors 501-1000. */
export function isTowerBoss(floor: number, level: number): boolean {
  const f = Math.max(1, Math.floor(floor));
  if (f <= BASE_TOWER_TOP_FLOOR) return level === LEVELS_PER_FLOOR;
  if (f < TOWER_BOSS_ONLY_START_FLOOR) {
    return level === LEVELS_PER_FLOOR && f % TOWER_BOSS_EVERY_N_FLOORS === 0;
  }
  return true;
}

export function npcPower(level: number, isBoss = false): number {
  const ratio = isBoss ? NPC_BOSS_POWER_RATIO : NPC_MOB_POWER_RATIO;
  if (level <= BASE_TOWER_LEVEL) {
    return Math.round(expectedPlayerPower(level) * expectedRankMultiplier(level) * ratio);
  }
  if (level <= BASE_TOWER_TOP_FLOOR * LEVELS_PER_FLOOR) {
    return Math.round(getExtendedCurve().basePower * extendedTowerMultiplier(level) * ratio);
  }
  return Math.round(TOWER_TOP_POWER * ascensionTowerMultiplier(level) * ratio);
}

export interface NpcStatProfile {
  Str: number;
  Def: number;
  Spd: number;
  Int: number;
  Luck: number;
  Pot: number;
  maxHP: number;
  power: number;
}

// NPC stat spread tuned for the subtractive combat engine:
// enough Str to threaten a balanced build, low Def so the player always lands
// damage, and a dedicated HP pool that scales with the same reference curve.
// Fractions sum to 1.0, so `power` is also the sum of the NPC's stats.
export function npcStatProfile(level: number, isBoss = false): NpcStatProfile {
  const power = npcPower(level, isBoss);
  return {
    Str: Math.round(power * 0.32),
    Def: Math.round(power * 0.05),
    Spd: Math.round(power * 0.23),
    Int: Math.round(power * 0.2),
    Luck: Math.round(power * 0.2),
    Pot: 0,
    maxHP: Math.round(power * 1.2),
    power,
  };
}

// ─── Extended tower debuffs (floors 51+) ──────────────────────────────────────
// The Mystic Tower drains challengers above floor 50: every fight starts with
// penalties carved out of the challenger's OWN stats, so the curse scales with
// the player instead of falling behind as builds grow. Floor 51 opens by
// draining 15% of every stat, ramping to the 40% cap (the minimum-stat floor in
// applyTowerDebuff keeps 10%) by floor 60 and holding there — measured against
// the real combat engine, a build carrying a few times the reference power still
// wins most fights, while an unupgraded build has to keep boosting gear.
export const TOWER_DEBUFF_START_FLOOR = BASE_TOWER_FLOORS + 1;

const TOWER_DEBUFF_SHARE_AT_START = 0.15;
const TOWER_DEBUFF_SHARE_AT_TOP = 0.4;
/** Floor where the curse reaches full strength; it holds at the cap above. */
export const TOWER_DEBUFF_FULL_FLOOR = 60;

export interface TowerDebuff {
  Str: number;
  Def: number;
  Spd: number;
  Int: number;
  Luck: number;
}

/**
 * Stat penalties the tower applies on floors 51+, or null below that.
 * Pass the challenger's pre-debuff stats so the curse is sized from their own
 * build (30% of each stat on floor 51, ramping to 70% by floor 100). Without
 * stats it falls back to a reference-power based cut.
 */
export function towerDebuff(
  globalLevel: number,
  stats?: { Str: number; Def: number; Spd: number; Int: number; Luck: number },
): TowerDebuff | null {
  const level = Math.max(1, globalLevel);
  const floor = Math.floor((level - 1) / LEVELS_PER_FLOOR) + 1;
  if (floor < TOWER_DEBUFF_START_FLOOR) return null;
  const span = TOWER_DEBUFF_FULL_FLOOR - TOWER_DEBUFF_START_FLOOR;
  const progress = span <= 0 ? 1 : Math.min(1, (floor - TOWER_DEBUFF_START_FLOOR) / span);
  const share = TOWER_DEBUFF_SHARE_AT_START + (TOWER_DEBUFF_SHARE_AT_TOP - TOWER_DEBUFF_SHARE_AT_START) * progress;
  if (stats) {
    const cut = (value: number) => Math.round(Math.max(0, value) * share);
    return {
      Str: cut(stats.Str),
      Def: cut(stats.Def),
      Spd: cut(stats.Spd),
      Int: cut(stats.Int),
      Luck: cut(stats.Luck),
    };
  }
  const reference = expectedPlayerPower(level) * expectedRankMultiplier(level);
  const cut = (portion: number) => Math.round(reference * portion * share);
  return {
    Str: cut(0.04),
    Def: cut(0.035),
    Spd: cut(0.035),
    Int: cut(0.035),
    Luck: cut(0.03),
  };
}

// ─── Extended tower troop requirement (floors 51-100) ─────────────────────────
// Above floor 50 the Mystic Tower refuses a lone champion: an army must march
// with them. The required force starts at 500 soldiers on floor 51 and grows to
// 20,000 by floor 100 — roughly what Champion-tier army upkeep can sustain.
export const TOWER_TROOP_REQUIREMENT_START_FLOOR = BASE_TOWER_FLOORS + 1;

const TOWER_TROOP_BASE = 500;
const TOWER_TROOP_TOP_MULTIPLIER = 40;

/** Soldiers needed to challenge the tower at this level, or 0 below floor 51. */
export function towerTroopRequirement(globalLevel: number): number {
  const level = Math.max(1, globalLevel);
  const floor = Math.floor((level - 1) / LEVELS_PER_FLOOR) + 1;
  if (floor < TOWER_TROOP_REQUIREMENT_START_FLOOR) return 0;
  const span = BASE_TOWER_TOP_FLOOR - TOWER_TROOP_REQUIREMENT_START_FLOOR;
  const progress = span <= 0 ? 1 : Math.min(1, (floor - TOWER_TROOP_REQUIREMENT_START_FLOOR) / span);
  const required = TOWER_TROOP_BASE * Math.pow(TOWER_TROOP_TOP_MULTIPLIER, progress);
  return Math.round(required / 10) * 10;
}

/** Apply a tower debuff, never letting a stat drop below 10% of its value. */
export function applyTowerDebuff<T extends { Str: number; Def: number; Spd: number; Int: number; Luck: number }>(
  stats: T,
  debuff: TowerDebuff,
): T {
  const drain = (value: number, amount: number) => {
    const v = Math.max(0, value);
    return Math.max(Math.round(v * 0.1), Math.round(v - amount));
  };
  return {
    ...stats,
    Str: drain(stats.Str, debuff.Str),
    Def: drain(stats.Def, debuff.Def),
    Spd: drain(stats.Spd, debuff.Spd),
    Int: drain(stats.Int, debuff.Int),
    Luck: drain(stats.Luck, debuff.Luck),
  };
}

// ─── Battle rewards ───────────────────────────────────────────────────────────
export function battleGold(level: number): number {
  return Math.round(25 * Math.pow(Math.max(1, level), 1.6));
}

export function battleXp(level: number): number {
  return Math.round(25 * Math.pow(Math.max(1, level), 1.1));
}

// ─── Buildings ────────────────────────────────────────────────────────────────
export function buildingCost(baseCost: number, level: number): number {
  return Math.round(baseCost * Math.pow(Math.max(1, level), 1.8));
}

export function buildTimeSeconds(level: number): number {
  return Math.round(15 * Math.pow(Math.max(1, level), 1.6));
}

export function productionPerHour(level: number): number {
  return Math.round(12 * Math.pow(Math.max(1, level), 1.5));
}

export function storageCapacity(level: number): number {
  return 500 * Math.max(1, level);
}

// ─── Stat training ────────────────────────────────────────────────────────────
/** Training points required to raise a stat from `stat` to `stat + 1`. */
export function statTrainCost(stat: number): number {
  return Math.ceil(1 + Math.pow(Math.max(0, stat), 1.15) / 25);
}

// ─── Vault ────────────────────────────────────────────────────────────────────
/** Daily interest rate for the vault: 0.5% base + 0.1% per room level, cap 2.5%. */
export function vaultDailyRate(roomLevel: number): number {
  return Math.min(0.025, 0.005 + 0.001 * Math.max(0, roomLevel));
}

// ─── Rank progression ─────────────────────────────────────────────────────────
// Indexed by rank position (0 = Novice … 14 = Mythical Legend).
// One promotion per win check: a player must be promoted step by step.
//
// Wins are aligned with tower floors (~100 wins per floor) so the ladder is
// actually completable: the tower grants up to 5,000 wins, and the last rank
// needs 3,400. The floor gate is the primary pacing control.
const BASE_RANK_WINS_REQUIRED: number[] = [
  0, 10, 100, 200, 400, 600, 800, 1100, 1400, 1700, 2100, 2500, 2800, 3100, 3400,
];

const BASE_RANK_FLOOR_REQUIRED: number[] = [
  1, 1, 2, 3, 5, 7, 9, 12, 15, 18, 22, 26, 29, 32, 35,
];

// ─── Star ranks (Mythical Legend ★1 … ★100) ──────────────────────────────────
// Stars are earned in the extended tower (floors 51-100): two per floor, so
// ★1 unlocks on floor 51 and ★100 on floor 100. Wins are the long game — each
// star demands quadratically more tower wins than the last, so ★100 needs
// ~5,000,000 wins (roughly 500 full tower climbs) on top of every floor gate.
export const STAR_RANK_FIRST_FLOOR = 51;
export const STAR_RANK_WINS_STEP = 500;

export const RANK_WINS_REQUIRED: number[] = [
  ...BASE_RANK_WINS_REQUIRED,
  ...Array.from({ length: 100 }, (_, i) => 3400 + STAR_RANK_WINS_STEP * (i + 1) * (i + 1)),
];

export const RANK_FLOOR_REQUIRED: number[] = [
  ...BASE_RANK_FLOOR_REQUIRED,
  ...Array.from({ length: 100 }, (_, i) => STAR_RANK_FIRST_FLOOR + Math.floor(i / 2)),
];

// ─── Star ascension costs (★1 … ★100) ────────────────────────────────────────
// Meeting the win/floor gate is not enough for a star: every ascension above
// Mythical Legend also consumes gathered resources, scaling with the star so
// late promotions are a genuine grind across every gathering loop.
export interface StarRankUpCost {
  gold: number;
  craftingMats: number;
  runes: number;
  soulShards: number;
  mysticShards: number;
}

export function starRankUpCost(star: number): StarRankUpCost {
  const n = Math.max(1, star);
  return {
    gold: 25_000 * n * n,
    craftingMats: 100 * n,
    runes: 10 * n,
    soulShards: 50 * n,
    mysticShards: 5 * n,
  };
}

// ─── Crafting Mats (refined in the Research Lab) ─────────────────────────────
// Crafting Mats are the account resource every star ascension consumes. They
// are refined in the Research Lab's crafting bench from Mythril Ore, which is
// mined in the Mountain Caverns.
export const CRAFTING_MAT_RECIPE = {
  itemId: "mythril_ore",
  itemName: "Mythril Ore",
  orePerMat: 1,
  goldPerMat: 500,
  maxBatch: 500,
} as const;

/** Cost to ascend to `rank`, or null for base (non-star) ranks. */
export function starRankUpCostForRank(rank: string): StarRankUpCost | null {
  const star = Number(String(rank).split("★")[1]);
  return Number.isFinite(star) && star > 0 ? starRankUpCost(star) : null;
}

/** Rank a player is expected to be at for a given global level (UI/analytics). */
export function expectedRankIndex(level: number): number {
  const floor = Math.floor((Math.max(1, level) - 1) / LEVELS_PER_FLOOR) + 1;
  let idx = 0;
  for (let i = 0; i < RANK_FLOOR_REQUIRED.length; i++) {
    if (RANK_FLOOR_REQUIRED[i] <= floor) idx = i;
  }
  return idx;
}

// ─── Premium shop value curve ─────────────────────────────────────────────────
// A pack's $Valor price buys a slice of the reference power curve, so money
// advances a player as far as the price implies instead of a rounding error.
// 100 $Valor ($1) is worth half a tower floor (50 global levels) of power, so
// the top pack (9,999 $Valor / $99.99) covers the whole climb to the top floor.
// The curve stops at the raw reference: rank bonuses still have to be earned
// with wins, so a purchase opens the tower but never skips the ladder.
export const PACK_TOP_VALOR = 9_999;

/** Gold a player pays a name-scribe to rename one pet. */
export const PET_RENAME_COST = 25_000;

/** Global level whose reference power a pack of `priceValor` tokens is worth. */
export function packTargetLevel(priceValor: number): number {
  const topLevel = BASE_TOWER_TOP_FLOOR * LEVELS_PER_FLOOR;
  const share = Math.max(0, Math.min(1, priceValor / PACK_TOP_VALOR));
  return Math.max(1, Math.min(topLevel, Math.round(topLevel * share)));
}

/** Total power (sum of stats) a pack of `priceValor` tokens is worth. */
export function packPower(priceValor: number): number {
  return expectedPlayerPower(packTargetLevel(priceValor));
}

/** Training points that buy a pack's power (flat 10 TP per stat point). */
export function packTrainingPoints(priceValor: number): number {
  return packPower(priceValor) * 10;
}
