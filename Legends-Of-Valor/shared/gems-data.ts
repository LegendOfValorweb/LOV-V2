// ─── Gem system ───────────────────────────────────────────────────────────────
// Gems are forged from gathered materials, then infused into a socketed piece of
// gear. Every gem multiplies the host item's own stats (statPct of that stat)
// and adds a combat multiplier (damage, crit, guard or drain).
// ──────────────────────────────────────────────────────────────────────────────

export type GemStat = "Str" | "Def" | "Spd" | "Int" | "Luck";
export type GemTier = "lesser" | "greater" | "flawless";

export interface GemBonus {
  /** Multiplies outgoing combat damage. */
  damagePct?: number;
  /** Adds to critical-hit chance. */
  critPct?: number;
  /** Reduces incoming combat damage. */
  guardPct?: number;
  /** Converts part of the damage dealt into healing. */
  drainPct?: number;
}

export interface GemDefinition {
  id: string;
  name: string;
  tier: GemTier;
  color: string;
  /** Stat of the host weapon this gem multiplies. */
  stat: GemStat;
  /** Share of the host weapon's stat the gem adds (0.08 = +8%). */
  statPct: number;
  bonus: GemBonus;
  goldCost: number;
  materials: { id: string; qty: number }[];
}

export const GEM_TIER_LABEL: Record<GemTier, string> = {
  lesser: "Lesser",
  greater: "Greater",
  flawless: "Flawless",
};

export const GEM_TIER_COLOR: Record<GemTier, string> = {
  lesser: "hsl(142 60% 55%)",
  greater: "hsl(210 85% 62%)",
  flawless: "hsl(45 95% 58%)",
};

export const GEMS: GemDefinition[] = [
  {
    id: "lesser_ruby",
    name: "Lesser Ruby of Wrath",
    tier: "lesser",
    color: "#e0453f",
    stat: "Str",
    statPct: 0.08,
    bonus: { damagePct: 0.03 },
    goldCost: 2500,
    materials: [{ id: "raw_ruby", qty: 2 }, { id: "iron_ore", qty: 5 }],
  },
  {
    id: "lesser_sapphire",
    name: "Lesser Sapphire of Insight",
    tier: "lesser",
    color: "#3f7fe0",
    stat: "Int",
    statPct: 0.08,
    bonus: { damagePct: 0.03 },
    goldCost: 2500,
    materials: [{ id: "lake_crystal", qty: 2 }, { id: "silver_ore", qty: 5 }],
  },
  {
    id: "lesser_emerald",
    name: "Lesser Emerald of Haste",
    tier: "lesser",
    color: "#2fbf6a",
    stat: "Spd",
    statPct: 0.08,
    bonus: { critPct: 0.02 },
    goldCost: 2500,
    materials: [{ id: "glowing_mushroom", qty: 2 }, { id: "iron_ore", qty: 5 }],
  },
  {
    id: "lesser_topaz",
    name: "Lesser Topaz of Fortune",
    tier: "lesser",
    color: "#e0b13f",
    stat: "Luck",
    statPct: 0.08,
    bonus: { critPct: 0.03 },
    goldCost: 3000,
    materials: [{ id: "gold_nugget", qty: 2 }, { id: "silver_ore", qty: 5 }],
  },
  {
    id: "greater_obsidian",
    name: "Greater Obsidian Bulwark",
    tier: "greater",
    color: "#6a5acd",
    stat: "Def",
    statPct: 0.12,
    bonus: { guardPct: 0.06 },
    goldCost: 18000,
    materials: [{ id: "deep_iron", qty: 8 }, { id: "ruin_stone", qty: 5 }],
  },
  {
    id: "greater_bloodstone",
    name: "Greater Bloodstone",
    tier: "greater",
    color: "#a3132b",
    stat: "Str",
    statPct: 0.12,
    bonus: { drainPct: 0.05, damagePct: 0.02 },
    goldCost: 20000,
    materials: [{ id: "demon_bone", qty: 6 }, { id: "hellfire_ember", qty: 2 }],
  },
  {
    id: "greater_amethyst",
    name: "Greater Amethyst of Power",
    tier: "greater",
    color: "#9b4dd6",
    stat: "Int",
    statPct: 0.12,
    bonus: { damagePct: 0.07 },
    goldCost: 18000,
    materials: [{ id: "mana_crystal", qty: 6 }, { id: "aether_fragment", qty: 3 }],
  },
  {
    id: "flawless_void",
    name: "Flawless Void Prism",
    tier: "flawless",
    color: "#7b4dff",
    stat: "Luck",
    statPct: 0.18,
    bonus: { damagePct: 0.10, critPct: 0.05 },
    goldCost: 140000,
    materials: [{ id: "void_crystal", qty: 3 }, { id: "void_shard", qty: 2 }, { id: "chrono_crystal", qty: 1 }],
  },
  {
    id: "flawless_genesis",
    name: "Flawless Genesis Heart",
    tier: "flawless",
    color: "#ffd24a",
    stat: "Str",
    statPct: 0.22,
    bonus: { damagePct: 0.14, guardPct: 0.06, drainPct: 0.04 },
    goldCost: 260000,
    materials: [{ id: "genesis_fragment", qty: 1 }, { id: "world_tree_sap", qty: 2 }, { id: "essence_of_life", qty: 1 }],
  },
];

export const GEM_BY_ID: Record<string, GemDefinition> = Object.fromEntries(GEMS.map(g => [g.id, g]));

/** Gem inventory rows use this itemId prefix so they stay separate from gear. */
export const GEM_ITEM_PREFIX = "gem_";

export function gemItemId(gemId: string): string {
  return `${GEM_ITEM_PREFIX}${gemId}`;
}

export function gemFromItemId(itemId: string): GemDefinition | undefined {
  if (!itemId.startsWith(GEM_ITEM_PREFIX)) return undefined;
  return GEM_BY_ID[itemId.slice(GEM_ITEM_PREFIX.length)];
}

/** Sockets a piece of gear has by tier, plus any extra rolled sockets on the row. */
export function totalSockets(tier: string, bonusSockets = 0): number {
  const byTier: Record<string, number> = {
    normal: 1, super_rare: 1, initiate: 1, journeyman: 1,
    x_tier: 2, adept: 2, expert: 2, master: 2, grandmaster: 2,
    umr: 3, ssumr: 3, divine: 3, champion: 3, overlord: 3,
    sovereign: 3, ascendant: 3, legend: 3, mythic: 3, mythical_legend: 3,
  };
  return Math.max(0, (byTier[tier] ?? 1) + bonusSockets);
}

export interface GearCombatBonuses {
  damagePct: number;
  critPct: number;
  guardPct: number;
  drainPct: number;
}

export const EMPTY_GEAR_BONUSES: GearCombatBonuses = { damagePct: 0, critPct: 0, guardPct: 0, drainPct: 0 };

/** Sums the combat multipliers of every gem socketed in the given gear. */
export function gemCombatBonuses(gear: { gems?: { gemId: string }[] | null }[]): GearCombatBonuses {
  const total: GearCombatBonuses = { ...EMPTY_GEAR_BONUSES };
  for (const item of gear) {
    for (const gem of item.gems || []) {
      const def = GEM_BY_ID[gem.gemId];
      if (!def) continue;
      total.damagePct += def.bonus.damagePct || 0;
      total.critPct += def.bonus.critPct || 0;
      total.guardPct += def.bonus.guardPct || 0;
      total.drainPct += def.bonus.drainPct || 0;
    }
  }
  return total;
}
