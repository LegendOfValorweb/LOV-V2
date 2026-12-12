// ─── Gear combat bonuses ──────────────────────────────────────────────────────
// Turns reforging levels and socketed gems into combat multipliers. Used by the
// server's damage pipeline so equipment is felt in every PvP exchange.
// ──────────────────────────────────────────────────────────────────────────────

import { gemCombatBonuses, type GearCombatBonuses } from "./gems-data";

export interface EquippedGearRow {
  slot: string;
  itemId: string;
  upgradeLevel?: number | null;
  gems?: { gemId: string }[] | null;
}

/** Reforge levels feed each slot differently: weapons hit harder, armour guards. */
const LEVEL_BONUS_BY_SLOT: Record<string, { damagePct?: number; critPct?: number; guardPct?: number }> = {
  weapon:    { damagePct: 0.020, critPct: 0.004 },
  armor:     { guardPct: 0.015 },
  shield:    { guardPct: 0.010 },
  accessory1: { critPct: 0.003 },
  accessory2: { critPct: 0.003 },
};

export function gearCombatBonuses(gear: EquippedGearRow[]): GearCombatBonuses {
  const total: GearCombatBonuses = { damagePct: 0, critPct: 0, guardPct: 0, drainPct: 0 };

  for (const item of gear) {
    const level = Math.max(0, Math.min(10, item.upgradeLevel || 0));
    const perLevel = LEVEL_BONUS_BY_SLOT[item.slot];
    if (perLevel && level > 0) {
      total.damagePct += (perLevel.damagePct || 0) * level;
      total.critPct += (perLevel.critPct || 0) * level;
      total.guardPct += (perLevel.guardPct || 0) * level;
    }
  }

  const gems = gemCombatBonuses(gear);
  total.damagePct += gems.damagePct;
  total.critPct += gems.critPct;
  total.guardPct += gems.guardPct;
  total.drainPct += gems.drainPct;

  return total;
}
