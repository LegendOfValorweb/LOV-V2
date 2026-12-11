// ─── Legends of Valor — canonical balance curve ───────────────────────────────
// ONE source of truth for progression math. Import from here instead of
// hard-coding numbers in routes, combat engines or client pages, so that the
// tower, rewards, buildings and ranks all move along the same curve.
//
// "level" everywhere in this file means the player's GLOBAL level, i.e.
// (npcFloor - 1) * 100 + npcLevel. Use playerLevel() to derive it.
// ──────────────────────────────────────────────────────────────────────────────

export const LEVELS_PER_FLOOR = 100;
export const MAX_TOWER_FLOOR = 50;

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
// Used for matchmaking display, difficulty gates and reward calibration.
export function playerPower(level: number): number {
  const l = Math.max(1, level);
  return Math.round(60 + 14 * l * l);
}

export function playerHP(level: number): number {
  const l = Math.max(1, level);
  return Math.round(150 + 35 * l + 4 * l * l);
}

// ─── Tower scaling ────────────────────────────────────────────────────────────
export function towerEnemyPower(level: number): number {
  const l = Math.max(1, level);
  return Math.round(50 + 12 * l * l);
}

export function towerEnemyHP(level: number): number {
  const l = Math.max(1, level);
  return Math.round(120 + 30 * l + 3.5 * l * l);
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
export const RANK_WINS_REQUIRED: number[] = [
  0, 5, 15, 30, 60, 120, 240, 480, 950, 1900, 3800, 7500, 15000, 30000, 60000,
];

export const RANK_FLOOR_REQUIRED: number[] = [
  1, 1, 2, 3, 5, 7, 9, 12, 15, 18, 22, 26, 29, 32, 35,
];

/** Rank a player is expected to be at for a given global level (UI/analytics). */
export function expectedRankIndex(level: number): number {
  const l = Math.max(1, level);
  if (l <= 1) return 0;
  if (l <= 2) return 1;
  if (l <= 3) return 2;
  if (l <= 5) return 3;
  if (l <= 7) return 4;
  if (l <= 9) return 5;
  if (l <= 12) return 6;
  if (l <= 15) return 7;
  if (l <= 18) return 8;
  if (l <= 22) return 9;
  if (l <= 26) return 10;
  if (l <= 29) return 11;
  if (l <= 32) return 12;
  if (l <= 35) return 13;
  return 14;
}
