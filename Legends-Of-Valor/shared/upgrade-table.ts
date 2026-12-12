// ─── Gear upgrade table ───────────────────────────────────────────────────────
// Every piece of gear can be reforged up to +10. Each level multiplies the
// item's own stats, so upgrading is the main way a weapon keeps pace with you.
// Cost scales with the item's shop price and the level being bought.
// ──────────────────────────────────────────────────────────────────────────────

export const MAX_UPGRADE_LEVEL = 10;
/** Stats gain 8% of the item's base value per upgrade level (+80% at +10). */
export const UPGRADE_STAT_STEP = 0.08;

export function upgradeStatMultiplier(level: number): number {
  return 1 + UPGRADE_STAT_STEP * Math.max(0, Math.min(MAX_UPGRADE_LEVEL, level));
}

export function upgradeGoldCost(price: number, currentLevel: number): number {
  const base = Math.max(200, Math.round(price * (0.15 + 0.06 * currentLevel)));
  return base;
}

/** Materials consumed to buy the next level (currentLevel + 1). */
export function upgradeMaterials(nextLevel: number): { id: string; qty: number }[] {
  const mats: { id: string; qty: number }[] = [{ id: "iron_ore", qty: 4 + nextLevel }];
  if (nextLevel >= 4) mats.push({ id: "silver_ore", qty: 2 + (nextLevel - 3) });
  if (nextLevel >= 7) mats.push({ id: "mythril_ore", qty: 1 + (nextLevel - 6) });
  if (nextLevel >= 10) mats.push({ id: "chrono_crystal", qty: 1 });
  return mats;
}

export interface UpgradeStep {
  level: number;
  statMultiplier: number;
  gold: number;
  materials: { id: string; qty: number }[];
}

export function getUpgradeTable(price: number, currentLevel = 0): UpgradeStep[] {
  const steps: UpgradeStep[] = [];
  for (let level = currentLevel + 1; level <= MAX_UPGRADE_LEVEL; level++) {
    steps.push({
      level,
      statMultiplier: upgradeStatMultiplier(level),
      gold: upgradeGoldCost(price, level - 1),
      materials: upgradeMaterials(level),
    });
  }
  return steps;
}
