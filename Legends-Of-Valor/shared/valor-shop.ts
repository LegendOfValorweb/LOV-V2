// ─── Legends of Valor — $Valor Shop catalog ──────────────────────────────────
// ONE source of truth for the premium shop. The server grants exactly what is
// listed here and the client renders the labels from the same entries, so a
// pack can never advertise something the game cannot deliver.
//
// Pricing follows the $Valor token store (100 tokens = $1):
//   Tier I    499 $Valor  ($4.99)
//   Tier II 1,999 $Valor  ($19.99)
//   Tier III 3,000 $Valor ($30)
//   Tier IV  4,999 $Valor ($49.99)
//   Tier V   9,999 $Valor ($99.99)
//
// Value follows the reference power curve (see packTrainingPoints in ./balance):
// every pack carries the progression its price is worth as Training Points, the
// game's only power currency, so the price of a pack is exactly how far it can
// push a player. Category rewards (gear, eggs, skins, materials) ride on top as
// flavour, and gold stays deliberately modest because it is earned in the world.
//
//   $4.99 → ~floor 3     $19.99 → ~floor 10    $30 → ~floor 15
//   $49.99 → ~floor 25   $99.99 → ~floor 50 (full tower)
// ─────────────────────────────────────────────────────────────────────────────

import type { ItemTier } from "./schema";
import { packTrainingPoints } from "./balance";

export type ValorPackCategory =
  | "starter"
  | "wealth"
  | "gear"
  | "pets"
  | "cosmetics"
  | "fishing"
  | "crafting"
  | "guild"
  | "arena"
  | "materials"
  | "gems"
  | "legendary";

export const VALOR_PACK_CATEGORIES: { id: ValorPackCategory; label: string }[] = [
  { id: "starter", label: "Starter" },
  { id: "wealth", label: "Wealth" },
  { id: "gear", label: "Gear" },
  { id: "pets", label: "Pets" },
  { id: "cosmetics", label: "Cosmetics" },
  { id: "fishing", label: "Fishing" },
  { id: "crafting", label: "Crafting" },
  { id: "guild", label: "Guild" },
  { id: "arena", label: "Arena" },
  { id: "materials", label: "Materials" },
  { id: "gems", label: "Gems" },
  { id: "legendary", label: "Legendary" },
];

export type GearTier = Extract<ItemTier, "normal" | "super_rare" | "x_tier" | "umr" | "ssumr" | "divine">;
export type PetEggType = "basic" | "rare" | "epic" | "mythic";
export type SkinTicketRarity = "common" | "rare" | "epic" | "mythic";
export type SkinCategory = "character" | "pet" | "bird" | "base";

export type ValorPackItem =
  | { kind: "gold"; amount: number }
  | { kind: "trainingPoints"; amount: number }
  | { kind: "soulGins"; amount: number }
  | { kind: "beakCoins"; amount: number }
  | { kind: "runes"; amount: number }
  | { kind: "bait"; amount: number }
  | { kind: "craftingMats"; amount: number }
  | { kind: "mysticShards"; amount: number }
  | { kind: "soulShards"; amount: number }
  | { kind: "rubies"; amount: number }
  | { kind: "unityCoins"; amount: number }
  | { kind: "reviveTokens"; amount: number }
  | { kind: "gear"; tier: GearTier; amount: number }
  | { kind: "petEgg"; egg: PetEggType; amount: number }
  | { kind: "skinTickets"; rarity: SkinTicketRarity; amount: number }
  | { kind: "skin"; category: SkinCategory; skinId: string; name: string }
  | { kind: "title"; titleId: string; name: string }
  | { kind: "guildGold"; amount: number }
  | { kind: "vipDays"; days: number }
  | { kind: "material"; itemId: string; name: string; amount: number }
  | { kind: "gem"; gemId: string; name: string; amount: number };

export interface ValorPack {
  id: string;
  name: string;
  category: ValorPackCategory;
  description: string;
  /** Cost in $Valor tokens (100 tokens = $1). */
  priceValor: number;
  items: ValorPackItem[];
  featured?: boolean;
  bestValue?: boolean;
}

const GEAR_TIER_LABELS: Record<GearTier, string> = {
  normal: "Normal",
  super_rare: "Super Rare",
  x_tier: "X-Tier",
  umr: "UMR",
  ssumr: "SSUMR",
  divine: "Divine",
};

const EGG_LABELS: Record<PetEggType, string> = {
  basic: "Standard",
  rare: "Rare",
  epic: "Epic",
  mythic: "Mythic",
};

const RARITY_LABELS: Record<SkinTicketRarity, string> = {
  common: "Common",
  rare: "Rare",
  epic: "Epic",
  mythic: "Mythic",
};

const num = (value: number) => value.toLocaleString("en-US");

/** Human label for one pack reward — used by both the shop UI and the grant log. */
export function valorItemLabel(item: ValorPackItem): string {
  switch (item.kind) {
    case "gold":
      return `${num(item.amount)} Gold`;
    case "trainingPoints":
      return `${num(item.amount)} Training Points`;
    case "soulGins":
      return `${num(item.amount)} Soul Gins`;
    case "beakCoins":
      return `${num(item.amount)} Beak Coins`;
    case "runes":
      return `${num(item.amount)} Runes`;
    case "bait":
      return `${num(item.amount)} Fishing Bait`;
    case "craftingMats":
      return `${num(item.amount)} Crafting Materials`;
    case "mysticShards":
      return `${num(item.amount)} Mystic Shard${item.amount === 1 ? "" : "s"}`;
    case "soulShards":
      return `${num(item.amount)} Soul Shards`;
    case "rubies":
      return `${num(item.amount)} Rubies`;
    case "unityCoins":
      return `${num(item.amount)} Unity Coins`;
    case "reviveTokens":
      return `${num(item.amount)} Revival Token${item.amount === 1 ? "" : "s"}`;
    case "gear":
      return `${item.amount}× ${GEAR_TIER_LABELS[item.tier]} Gear`;
    case "petEgg":
      return `${item.amount}× ${EGG_LABELS[item.egg]} Pet Egg${item.amount === 1 ? "" : "s"}`;
    case "skinTickets":
      return `${item.amount}× ${RARITY_LABELS[item.rarity]} Skin Ticket${item.amount === 1 ? "" : "s"}`;
    case "skin":
      return `${item.name} Skin`;
    case "title":
      return `Title: ${item.name}`;
    case "guildGold":
      return `${num(item.amount)} Gold to Guild Bank`;
    case "vipDays":
      return `VIP Status (${item.days} days)`;
    case "material":
      return `${num(item.amount)}× ${item.name}`;
    case "gem":
      return `${num(item.amount)}× ${item.name}`;
  }
}

export function valorPackContents(pack: ValorPack): string[] {
  return pack.items.map(valorItemLabel);
}

/** Price tier (1-5) for a pack price. */
export function valorPackTier(priceValor: number): number {
  if (priceValor <= 499) return 1;
  if (priceValor <= 1999) return 2;
  if (priceValor <= 3000) return 3;
  if (priceValor <= 4999) return 4;
  return 5;
}

const ROMAN = ["I", "II", "III", "IV", "V"];

export function valorPackTierLabel(priceValor: number): string {
  return `Tier ${ROMAN[valorPackTier(priceValor) - 1]}`;
}

/** Cash equivalent of a $Valor price (100 tokens = $1). */
export function valorUsdLabel(priceValor: number): string {
  const usd = priceValor / 100;
  return `$${usd % 1 === 0 ? usd.toFixed(0) : usd.toFixed(2)}`;
}

const PACK_CATALOG: ValorPack[] = [
  // ─── Tier I — 499 $Valor ($4.99) ───────────────────────────────────────────
  {
    id: "starter_adventurer",
    name: "Adventurer's Starter",
    category: "starter",
    description: "The first step: gold, training, pet feed and bait for the road ahead.",
    priceValor: 499,
    featured: true,
    items: [
      { kind: "gold", amount: 2_500 },
      { kind: "soulGins", amount: 50 },
      { kind: "beakCoins", amount: 25 },
      { kind: "bait", amount: 10 },
    ],
  },
  {
    id: "starter_scholar",
    name: "Scholar's Kit",
    category: "starter",
    description: "Training points, runes and materials for heroes who prepare before they fight.",
    priceValor: 499,
    items: [
      { kind: "runes", amount: 5 },
      { kind: "craftingMats", amount: 15 },
    ],
  },
  {
    id: "gear_super_rare",
    name: "Super Rare Armory",
    category: "gear",
    description: "Two random Super Rare items delivered straight to your inventory.",
    priceValor: 499,
    items: [
      { kind: "gear", tier: "super_rare", amount: 2 },
      { kind: "gold", amount: 500 },
    ],
  },
  {
    id: "pets_hatchling",
    name: "Hatchling Bundle",
    category: "pets",
    description: "Two rare eggs and the soul gins to start training your first companion.",
    priceValor: 499,
    items: [
      { kind: "petEgg", egg: "rare", amount: 2 },
      { kind: "soulGins", amount: 100 },
    ],
  },
  {
    id: "cosmetics_style",
    name: "Style Pack",
    category: "cosmetics",
    description: "Skin tickets for the Cosmetics Shop — pick the look you actually want.",
    priceValor: 499,
    items: [
      { kind: "skinTickets", rarity: "rare", amount: 2 },
      { kind: "skinTickets", rarity: "epic", amount: 1 },
    ],
  },
  {
    id: "fishing_angler",
    name: "Angler's Kit",
    category: "fishing",
    description: "Bait and crafting materials for a long day at Crystal Lake.",
    priceValor: 499,
    items: [
      { kind: "bait", amount: 150 },
      { kind: "craftingMats", amount: 25 },
      { kind: "gold", amount: 500 },
    ],
  },

  // ─── Tier II — 1,999 $Valor ($19.99) ───────────────────────────────────────
  {
    id: "wealth_fortune",
    name: "Fortune Bundle",
    category: "wealth",
    description: "A gold purse backed by the full training power of its price tier.",
    priceValor: 1_999,
    items: [
      { kind: "gold", amount: 8_000 },
      { kind: "soulGins", amount: 250 },
      { kind: "beakCoins", amount: 150 },
    ],
  },
  {
    id: "gear_x_tier",
    name: "X-Tier Arsenal",
    category: "gear",
    description: "Two random X-Tier items plus runes to enchant them.",
    priceValor: 1_999,
    items: [
      { kind: "gear", tier: "x_tier", amount: 2 },
      { kind: "gold", amount: 1_500 },
      { kind: "runes", amount: 10 },
    ],
  },
  {
    id: "pets_menagerie",
    name: "Menagerie Pack",
    category: "pets",
    description: "An epic egg, two rare eggs and the feed to raise them.",
    priceValor: 1_999,
    items: [
      { kind: "petEgg", egg: "epic", amount: 1 },
      { kind: "petEgg", egg: "rare", amount: 2 },
      { kind: "soulGins", amount: 400 },
    ],
  },
  {
    id: "cosmetics_legendary",
    name: "Legendary Look",
    category: "cosmetics",
    description: "A mythic skin ticket, two epic tickets and rubies for the shop.",
    priceValor: 1_999,
    items: [
      { kind: "skinTickets", rarity: "mythic", amount: 1 },
      { kind: "skinTickets", rarity: "epic", amount: 2 },
      { kind: "rubies", amount: 1_500 },
    ],
  },
  {
    id: "crafting_artisan",
    name: "Artisan's Crate",
    category: "crafting",
    description: "Materials, runes and mystic shards to keep the workshop running.",
    priceValor: 1_999,
    items: [
      { kind: "craftingMats", amount: 150 },
      { kind: "runes", amount: 30 },
      { kind: "mysticShards", amount: 2 },
    ],
  },
  {
    id: "arena_gladiator",
    name: "Gladiator's Cache",
    category: "arena",
    description: "Soul shards, training points and revival tokens for the arena grind.",
    priceValor: 1_999,
    items: [
      { kind: "soulShards", amount: 500 },
      { kind: "reviveTokens", amount: 2 },
    ],
  },

  // ─── Tier III — 3,000 $Valor ($30) ─────────────────────────────────────────
  {
    id: "gear_umr",
    name: "UMR War Chest",
    category: "gear",
    description: "Two random UMR items — the tier where the tower stops being polite.",
    priceValor: 3_000,
    featured: true,
    items: [
      { kind: "gear", tier: "umr", amount: 2 },
      { kind: "gold", amount: 3_000 },
      { kind: "runes", amount: 20 },
    ],
  },
  {
    id: "pets_mythic",
    name: "Mythic Nest",
    category: "pets",
    description: "One mythic egg and two epic eggs, hatched on the spot.",
    priceValor: 3_000,
    items: [
      { kind: "petEgg", egg: "mythic", amount: 1 },
      { kind: "petEgg", egg: "epic", amount: 2 },
      { kind: "soulGins", amount: 750 },
    ],
  },
  {
    id: "guild_supporter",
    name: "Guild Supporter",
    category: "guild",
    description: "Deposits gold straight into your guild bank, plus unity coins for the guild shop.",
    priceValor: 3_000,
    items: [
      { kind: "guildGold", amount: 150_000 },
      { kind: "unityCoins", amount: 150 },
      { kind: "runes", amount: 15 },
    ],
  },
  {
    id: "fishing_master",
    name: "Master Angler",
    category: "fishing",
    description: "A deep bait reserve, materials, a mystic shard and pet feed.",
    priceValor: 3_000,
    items: [
      { kind: "bait", amount: 750 },
      { kind: "craftingMats", amount: 200 },
      { kind: "mysticShards", amount: 2 },
      { kind: "soulGins", amount: 300 },
    ],
  },
  {
    id: "cosmetics_celestial",
    name: "Celestial Wardrobe",
    category: "cosmetics",
    description: "Unlocks the Celestial Guardian skin outright, with mythic tickets to spare.",
    priceValor: 3_000,
    items: [
      { kind: "skin", category: "character", skinId: "celestial_guardian", name: "Celestial Guardian" },
      { kind: "skinTickets", rarity: "mythic", amount: 2 },
      { kind: "rubies", amount: 2_000 },
    ],
  },
  {
    id: "arena_veteran",
    name: "Arena Veteran",
    category: "arena",
    description: "Shards, training and revivals for a full season of duels.",
    priceValor: 3_000,
    items: [
      { kind: "soulShards", amount: 1_000 },
      { kind: "reviveTokens", amount: 3 },
      { kind: "gold", amount: 2_000 },
    ],
  },

  // ─── Tier IV — 4,999 $Valor ($49.99) ───────────────────────────────────────
  {
    id: "valor_hero",
    name: "Valor Hero Bundle",
    category: "legendary",
    description: "UMR gear, a mythic egg, VIP status and the Hero of Valor title.",
    priceValor: 4_999,
    featured: true,
    items: [
      { kind: "gold", amount: 15_000 },
      { kind: "soulGins", amount: 1_500 },
      { kind: "beakCoins", amount: 750 },
      { kind: "bait", amount: 250 },
      { kind: "gear", tier: "umr", amount: 2 },
      { kind: "petEgg", egg: "mythic", amount: 1 },
      { kind: "skinTickets", rarity: "epic", amount: 3 },
      { kind: "runes", amount: 50 },
      { kind: "vipDays", days: 30 },
      { kind: "title", titleId: "title_valor_hero", name: "Hero of Valor" },
    ],
  },
  {
    id: "gear_ssumr",
    name: "SSUMR Relic Vault",
    category: "gear",
    description: "Two random SSUMR relics for the top of the tower.",
    priceValor: 4_999,
    items: [
      { kind: "gear", tier: "ssumr", amount: 2 },
      { kind: "gold", amount: 6_000 },
      { kind: "runes", amount: 30 },
    ],
  },
  {
    id: "wealth_treasury",
    name: "Royal Treasury",
    category: "wealth",
    description: "A royal gold reserve and rubies on top of the training power of its price tier.",
    priceValor: 4_999,
    items: [
      { kind: "gold", amount: 25_000 },
      { kind: "soulGins", amount: 1_000 },
      { kind: "beakCoins", amount: 500 },
      { kind: "rubies", amount: 3_000 },
    ],
  },
  {
    id: "arena_champion",
    name: "Champion's War Kit",
    category: "arena",
    description: "A heavy PvP stockpile: soul shards, training and five revival tokens.",
    priceValor: 4_999,
    items: [
      { kind: "soulShards", amount: 1_500 },
      { kind: "reviveTokens", amount: 5 },
      { kind: "gold", amount: 6_000 },
    ],
  },
  {
    id: "guild_warchest",
    name: "Guild War Chest",
    category: "guild",
    description: "A large guild bank deposit, unity coins and runes for the guild war.",
    priceValor: 4_999,
    items: [
      { kind: "guildGold", amount: 500_000 },
      { kind: "unityCoins", amount: 400 },
      { kind: "runes", amount: 40 },
    ],
  },
  {
    id: "crafting_runeforge",
    name: "Rune Forge",
    category: "crafting",
    description: "A bulk rune shipment with materials and shards to spend them on.",
    priceValor: 4_999,
    items: [
      { kind: "runes", amount: 100 },
      { kind: "craftingMats", amount: 400 },
      { kind: "mysticShards", amount: 5 },
    ],
  },
  {
    id: "pets_mythic_menagerie",
    name: "Mythic Menagerie",
    category: "pets",
    description: "Two mythic eggs and three epic eggs, plus a deep feed reserve.",
    priceValor: 4_999,
    items: [
      { kind: "petEgg", egg: "mythic", amount: 2 },
      { kind: "petEgg", egg: "epic", amount: 3 },
      { kind: "soulGins", amount: 1_500 },
    ],
  },

  // ─── Tier V — 9,999 $Valor ($99.99) ────────────────────────────────────────
  {
    id: "conqueror_legacy",
    name: "Conqueror's Legacy",
    category: "legendary",
    description: "Divine and SSUMR gear, mythic eggs, mythic tickets, VIP and the Conqueror title.",
    priceValor: 9_999,
    featured: true,
    items: [
      { kind: "gold", amount: 40_000 },
      { kind: "soulGins", amount: 5_000 },
      { kind: "beakCoins", amount: 2_500 },
      { kind: "gear", tier: "divine", amount: 1 },
      { kind: "gear", tier: "ssumr", amount: 2 },
      { kind: "petEgg", egg: "mythic", amount: 2 },
      { kind: "skinTickets", rarity: "mythic", amount: 5 },
      { kind: "runes", amount: 100 },
      { kind: "mysticShards", amount: 5 },
      { kind: "rubies", amount: 10_000 },
      { kind: "vipDays", days: 30 },
      { kind: "title", titleId: "title_conqueror", name: "Conqueror of Legends" },
    ],
  },
  {
    id: "gear_divine",
    name: "Divine Armory",
    category: "gear",
    description: "Two random Divine items — the strongest gear in the game, straight to your inventory.",
    priceValor: 9_999,
    bestValue: true,
    items: [
      { kind: "gear", tier: "divine", amount: 2 },
      { kind: "gold", amount: 20_000 },
      { kind: "runes", amount: 50 },
    ],
  },
  {
    id: "cosmetics_wardrobe",
    name: "Wardrobe of Legends",
    category: "cosmetics",
    description: "Two premium skins unlocked outright, five mythic tickets and 5,000 rubies.",
    priceValor: 9_999,
    items: [
      { kind: "skin", category: "character", skinId: "celestial_guardian", name: "Celestial Guardian" },
      { kind: "skin", category: "base", skinId: "void_dimension", name: "Void Dimension" },
      { kind: "skinTickets", rarity: "mythic", amount: 5 },
      { kind: "rubies", amount: 5_000 },
    ],
  },
  {
    id: "guild_sovereign",
    name: "Guild Sovereign",
    category: "guild",
    description: "A sovereign-sized guild bank deposit with unity coins and runes for the war effort.",
    priceValor: 9_999,
    items: [
      { kind: "guildGold", amount: 1_500_000 },
      { kind: "unityCoins", amount: 1_000 },
      { kind: "runes", amount: 100 },
    ],
  },
  {
    id: "pets_mythic_herd",
    name: "Mythic Herd",
    category: "pets",
    description: "Three mythic eggs and a mountain of feed to raise a full battle team.",
    priceValor: 9_999,
    items: [
      { kind: "petEgg", egg: "mythic", amount: 3 },
      { kind: "soulGins", amount: 3_000 },
      { kind: "beakCoins", amount: 1_000 },
    ],
  },
  // ─── Materials & gems — advancement for players who buy their way forward ──
  {
    id: "materials_ore_run",
    name: "Ore Run",
    category: "materials",
    description: "Iron and silver ore for reforging and gem forging, plus the gold to pay the forge.",
    priceValor: 499,
    items: [
      { kind: "material", itemId: "iron_ore", name: "Iron Ore", amount: 40 },
      { kind: "material", itemId: "silver_ore", name: "Silver Ore", amount: 15 },
      { kind: "gold", amount: 3_000 },
    ],
  },
  {
    id: "materials_deep_vein",
    name: "Deep Vein Shipment",
    category: "materials",
    description: "A bulk ore shipment including mythril and a chrono crystal for the final reforge.",
    priceValor: 1_999,
    items: [
      { kind: "material", itemId: "iron_ore", name: "Iron Ore", amount: 150 },
      { kind: "material", itemId: "silver_ore", name: "Silver Ore", amount: 60 },
      { kind: "material", itemId: "mythril_ore", name: "Mythril Ore", amount: 20 },
      { kind: "craftingMats", amount: 100 },
      { kind: "gold", amount: 8_000 },
    ],
  },
  {
    id: "materials_forge_mountain",
    name: "Forge Mountain",
    category: "materials",
    description: "Everything a forge needs for a whole season of reforging and gem cutting.",
    priceValor: 4_999,
    items: [
      { kind: "material", itemId: "iron_ore", name: "Iron Ore", amount: 400 },
      { kind: "material", itemId: "silver_ore", name: "Silver Ore", amount: 160 },
      { kind: "material", itemId: "mythril_ore", name: "Mythril Ore", amount: 60 },
      { kind: "material", itemId: "chrono_crystal", name: "Chrono Crystal", amount: 3 },
      { kind: "craftingMats", amount: 300 },
      { kind: "gold", amount: 20_000 },
    ],
  },
  {
    id: "gems_lesser_cache",
    name: "Lesser Gem Cache",
    category: "gems",
    description: "A starter set of forged gems — socket them into reforged gear for instant power.",
    priceValor: 499,
    items: [
      { kind: "gem", gemId: "lesser_ruby", name: "Lesser Ruby of Wrath", amount: 1 },
      { kind: "gem", gemId: "lesser_sapphire", name: "Lesser Sapphire of Insight", amount: 1 },
      { kind: "gold", amount: 1_000 },
    ],
  },
  {
    id: "gems_greater_cache",
    name: "Greater Gem Cache",
    category: "gems",
    description: "Greater gems across several stats, with runes to reforge the host gear.",
    priceValor: 1_999,
    items: [
      { kind: "gem", gemId: "greater_amethyst", name: "Greater Amethyst of Power", amount: 2 },
      { kind: "gem", gemId: "greater_obsidian", name: "Greater Obsidian Bulwark", amount: 1 },
      { kind: "gem", gemId: "greater_bloodstone", name: "Greater Bloodstone", amount: 1 },
      { kind: "runes", amount: 15 },
      { kind: "gold", amount: 4_000 },
    ],
  },
  {
    id: "gems_flawless_cache",
    name: "Flawless Gem Vault",
    category: "gems",
    description: "The strongest gems in the game, ready to socket into your best weapon.",
    priceValor: 4_999,
    items: [
      { kind: "gem", gemId: "flawless_void", name: "Flawless Void Prism", amount: 2 },
      { kind: "gem", gemId: "flawless_genesis", name: "Flawless Genesis Heart", amount: 1 },
      { kind: "gem", gemId: "flawless_void", name: "Flawless Void Prism", amount: 1 },
      { kind: "runes", amount: 40 },
      { kind: "gold", amount: 12_000 },
    ],
  },
  {
    id: "gems_gemlord",
    name: "Gemlord's Hoard",
    category: "gems",
    description: "A full socket set of flawless gems plus the materials to keep forging more.",
    priceValor: 9_999,
    bestValue: true,
    items: [
      { kind: "gem", gemId: "flawless_void", name: "Flawless Void Prism", amount: 3 },
      { kind: "gem", gemId: "flawless_genesis", name: "Flawless Genesis Heart", amount: 2 },
      { kind: "gem", gemId: "flawless_void", name: "Flawless Void Prism", amount: 2 },
      { kind: "craftingMats", amount: 500 },
      { kind: "runes", amount: 100 },
      { kind: "gold", amount: 30_000 },
    ],
  },
  {
    id: "arena_legend",
    name: "Arena Legend",
    category: "arena",
    description: "The full PvP warchest: shards, training, revivals and gold for repairs.",
    priceValor: 9_999,
    items: [
      { kind: "soulShards", amount: 5_000 },
      { kind: "reviveTokens", amount: 10 },
      { kind: "gold", amount: 15_000 },
    ],
  },
];

// Every pack grants the progression its price is worth as Training Points — the
// game's only power currency — so spending money advances a player exactly as
// far as the price implies. Category rewards stay as flavour on top of that core.
export const VALOR_PACKS: ValorPack[] = PACK_CATALOG.map((pack) => {
  const core: ValorPackItem = { kind: "trainingPoints", amount: packTrainingPoints(pack.priceValor) };
  return {
    ...pack,
    items: [core, ...pack.items.filter((item) => item.kind !== "trainingPoints")],
  };
});

export function getValorPack(id: string): ValorPack | undefined {
  return VALOR_PACKS.find((pack) => pack.id === id);
}
