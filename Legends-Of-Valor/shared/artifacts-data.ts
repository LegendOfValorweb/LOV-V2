// ─── Artifacts ───────────────────────────────────────────────────────────────
// A player receives exactly ONE artifact, assigned at random the first time
// they reach Mythical Legend ★1. An artifact has ten sockets that only accept
// Mythical Legend tier gear, and its OP skill only works in player-vs-player
// combat — every bonus here is dormant inside the Mystic Tower.
//
// One source of truth for the catalog, the socket rules and the PvP bonuses so
// server combat, the API and the client UI all agree.

export type ArtifactEffect = "lifesteal" | "crit" | "damage" | "guard" | "overwhelm";

export interface ArtifactSkill {
  name: string;
  description: string;
  effect: ArtifactEffect;
  /** Magnitude of the effect as a fraction (0.35 = 35%). */
  value: number;
  /** PvP-only surge applied to every combat stat (0.4 = +40%). */
  statBoostPct: number;
}

export interface Artifact {
  id: string;
  name: string;
  epithet: string;
  skill: ArtifactSkill;
}

/** Sockets on every artifact. */
export const ARTIFACT_SLOT_COUNT = 10;

/** Only gear of this item tier may be socketed. */
export const ARTIFACT_GEAR_TIER = "mythical_legend";

export const ARTIFACT_GEAR_TIER_LABEL = "Mythical Legend";

const pvpOnly = "PvP only — dormant inside the Mystic Tower.";

export const ARTIFACTS: Artifact[] = [
  // ── Lifesteal ──────────────────────────────────────────────────────────────
  {
    id: "artifact-0",
    name: "Heart of the Crimson Star",
    epithet: "Starfeast",
    skill: { name: "Starfeast", effect: "lifesteal", value: 0.25, statBoostPct: 0.25, description: `Drains 25% of the damage you deal back as health. ${pvpOnly}` },
  },
  {
    id: "artifact-1",
    name: "Chalice of Endless Night",
    epithet: "Nightwell",
    skill: { name: "Nightwell", effect: "lifesteal", value: 0.27, statBoostPct: 0.28, description: `Drains 27% of the damage you deal back as health. ${pvpOnly}` },
  },
  {
    id: "artifact-2",
    name: "Fang of the First Vampire",
    epithet: "Bloodcall",
    skill: { name: "Bloodcall", effect: "lifesteal", value: 0.29, statBoostPct: 0.31, description: `Drains 29% of the damage you deal back as health. ${pvpOnly}` },
  },
  {
    id: "artifact-3",
    name: "Crown of the Sanguine King",
    epithet: "Crimson Crown",
    skill: { name: "Crimson Crown", effect: "lifesteal", value: 0.31, statBoostPct: 0.34, description: `Drains 31% of the damage you deal back as health. ${pvpOnly}` },
  },
  {
    id: "artifact-4",
    name: "Soulforge Ember",
    epithet: "Soulfire",
    skill: { name: "Soulfire", effect: "lifesteal", value: 0.33, statBoostPct: 0.37, description: `Drains 33% of the damage you deal back as health. ${pvpOnly}` },
  },
  {
    id: "artifact-5",
    name: "Shroud of the Pale Sovereign",
    epithet: "Pale Communion",
    skill: { name: "Pale Communion", effect: "lifesteal", value: 0.35, statBoostPct: 0.40, description: `Drains 35% of the damage you deal back as health. ${pvpOnly}` },
  },
  {
    id: "artifact-6",
    name: "Ring of the Devouring Moon",
    epithet: "Moonfeast",
    skill: { name: "Moonfeast", effect: "lifesteal", value: 0.37, statBoostPct: 0.43, description: `Drains 37% of the damage you deal back as health. ${pvpOnly}` },
  },
  {
    id: "artifact-7",
    name: "Orb of Writhing Hunger",
    epithet: "Hungering Void",
    skill: { name: "Hungering Void", effect: "lifesteal", value: 0.39, statBoostPct: 0.46, description: `Drains 39% of the damage you deal back as health. ${pvpOnly}` },
  },
  {
    id: "artifact-8",
    name: "Banner of the Bloodsworn",
    epithet: "Bloodsworn Pact",
    skill: { name: "Bloodsworn Pact", effect: "lifesteal", value: 0.42, statBoostPct: 0.49, description: `Drains 42% of the damage you deal back as health. ${pvpOnly}` },
  },
  {
    id: "artifact-9",
    name: "Relic of the Undying Court",
    epithet: "Undying Court",
    skill: { name: "Undying Court", effect: "lifesteal", value: 0.45, statBoostPct: 0.52, description: `Drains 45% of the damage you deal back as health. ${pvpOnly}` },
  },

  // ── Critical strikes ──────────────────────────────────────────────────────
  {
    id: "artifact-10",
    name: "Eye of the Starborn Assassin",
    epithet: "Perfect Sight",
    skill: { name: "Perfect Sight", effect: "crit", value: 0.25, statBoostPct: 0.26, description: `+25% critical strike chance in duels. ${pvpOnly}` },
  },
  {
    id: "artifact-11",
    name: "Dagger of the Hollow Eclipse",
    epithet: "Eclipse Strike",
    skill: { name: "Eclipse Strike", effect: "crit", value: 0.28, statBoostPct: 0.29, description: `+28% critical strike chance in duels. ${pvpOnly}` },
  },
  {
    id: "artifact-12",
    name: "Crown of the Void Oracle",
    epithet: "Fate Reading",
    skill: { name: "Fate Reading", effect: "crit", value: 0.31, statBoostPct: 0.32, description: `+31% critical strike chance in duels. ${pvpOnly}` },
  },
  {
    id: "artifact-13",
    name: "Sigil of the Shattered Hour",
    epithet: "Shattered Hour",
    skill: { name: "Shattered Hour", effect: "crit", value: 0.33, statBoostPct: 0.35, description: `+33% critical strike chance in duels. ${pvpOnly}` },
  },
  {
    id: "artifact-14",
    name: "Cloak of the Nameless Blade",
    epithet: "Nameless Cut",
    skill: { name: "Nameless Cut", effect: "crit", value: 0.36, statBoostPct: 0.38, description: `+36% critical strike chance in duels. ${pvpOnly}` },
  },
  {
    id: "artifact-15",
    name: "Lens of the Infinite Hunt",
    epithet: "Infinite Hunt",
    skill: { name: "Infinite Hunt", effect: "crit", value: 0.38, statBoostPct: 0.41, description: `+38% critical strike chance in duels. ${pvpOnly}` },
  },
  {
    id: "artifact-16",
    name: "Gauntlet of the Last Duelist",
    epithet: "Duelist's Read",
    skill: { name: "Duelist's Read", effect: "crit", value: 0.41, statBoostPct: 0.44, description: `+41% critical strike chance in duels. ${pvpOnly}` },
  },
  {
    id: "artifact-17",
    name: "Pendant of the Falling Star",
    epithet: "Starfall",
    skill: { name: "Starfall", effect: "crit", value: 0.44, statBoostPct: 0.47, description: `+44% critical strike chance in duels. ${pvpOnly}` },
  },
  {
    id: "artifact-18",
    name: "Mask of the Silent Judge",
    epithet: "Silent Verdict",
    skill: { name: "Silent Verdict", effect: "crit", value: 0.47, statBoostPct: 0.50, description: `+47% critical strike chance in duels. ${pvpOnly}` },
  },
  {
    id: "artifact-19",
    name: "Tome of Certain Death",
    epithet: "Certain Death",
    skill: { name: "Certain Death", effect: "crit", value: 0.50, statBoostPct: 0.53, description: `+50% critical strike chance in duels. ${pvpOnly}` },
  },

  // ── Raw damage ────────────────────────────────────────────────────────────
  {
    id: "artifact-20",
    name: "Gauntlets of the Worldbreaker",
    epithet: "Worldbreak",
    skill: { name: "Worldbreak", effect: "damage", value: 0.35, statBoostPct: 0.28, description: `Deal 35% more damage to other players. ${pvpOnly}` },
  },
  {
    id: "artifact-21",
    name: "Warlord's Banner of Ruin",
    epithet: "Ruin March",
    skill: { name: "Ruin March", effect: "damage", value: 0.40, statBoostPct: 0.31, description: `Deal 40% more damage to other players. ${pvpOnly}` },
  },
  {
    id: "artifact-22",
    name: "Spear of the Burning Horizon",
    epithet: "Horizon Burn",
    skill: { name: "Horizon Burn", effect: "damage", value: 0.45, statBoostPct: 0.34, description: `Deal 45% more damage to other players. ${pvpOnly}` },
  },
  {
    id: "artifact-23",
    name: "Crown of the Conquering Dawn",
    epithet: "Dawn Conquest",
    skill: { name: "Dawn Conquest", effect: "damage", value: 0.50, statBoostPct: 0.38, description: `Deal 50% more damage to other players. ${pvpOnly}` },
  },
  {
    id: "artifact-24",
    name: "Warhorn of the Endless Legion",
    epithet: "Legion Roar",
    skill: { name: "Legion Roar", effect: "damage", value: 0.55, statBoostPct: 0.42, description: `Deal 55% more damage to other players. ${pvpOnly}` },
  },
  {
    id: "artifact-25",
    name: "Hammer of the Sundered Sky",
    epithet: "Skyfall",
    skill: { name: "Skyfall", effect: "damage", value: 0.60, statBoostPct: 0.46, description: `Deal 60% more damage to other players. ${pvpOnly}` },
  },
  {
    id: "artifact-26",
    name: "Scepter of Absolute Dominion",
    epithet: "Dominion",
    skill: { name: "Dominion", effect: "damage", value: 0.65, statBoostPct: 0.50, description: `Deal 65% more damage to other players. ${pvpOnly}` },
  },
  {
    id: "artifact-27",
    name: "Blade of the Final Verdict",
    epithet: "Final Verdict",
    skill: { name: "Final Verdict", effect: "damage", value: 0.70, statBoostPct: 0.55, description: `Deal 70% more damage to other players. ${pvpOnly}` },
  },
  {
    id: "artifact-28",
    name: "Idol of the Devouring Flame",
    epithet: "Devouring Flame",
    skill: { name: "Devouring Flame", effect: "damage", value: 0.75, statBoostPct: 0.60, description: `Deal 75% more damage to other players. ${pvpOnly}` },
  },
  {
    id: "artifact-29",
    name: "Standard of the Iron Throne",
    epithet: "Iron Advance",
    skill: { name: "Iron Advance", effect: "damage", value: 0.80, statBoostPct: 0.65, description: `Deal 80% more damage to other players. ${pvpOnly}` },
  },

  // ── Guard ─────────────────────────────────────────────────────────────────
  {
    id: "artifact-30",
    name: "Aegis of the Unbroken Wall",
    epithet: "Unbroken",
    skill: { name: "Unbroken", effect: "guard", value: 0.20, statBoostPct: 0.25, description: `Take 20% less damage from other players. ${pvpOnly}` },
  },
  {
    id: "artifact-31",
    name: "Mantle of the Iron Saint",
    epithet: "Iron Sanctity",
    skill: { name: "Iron Sanctity", effect: "guard", value: 0.23, statBoostPct: 0.28, description: `Take 23% less damage from other players. ${pvpOnly}` },
  },
  {
    id: "artifact-32",
    name: "Bulwark of the Silent Mountain",
    epithet: "Mountain's Patience",
    skill: { name: "Mountain's Patience", effect: "guard", value: 0.26, statBoostPct: 0.31, description: `Take 26% less damage from other players. ${pvpOnly}` },
  },
  {
    id: "artifact-33",
    name: "Crown of the Adamant Sovereign",
    epithet: "Adamant Rule",
    skill: { name: "Adamant Rule", effect: "guard", value: 0.29, statBoostPct: 0.34, description: `Take 29% less damage from other players. ${pvpOnly}` },
  },
  {
    id: "artifact-34",
    name: "Ward of the Eternal Vigil",
    epithet: "Eternal Vigil",
    skill: { name: "Eternal Vigil", effect: "guard", value: 0.32, statBoostPct: 0.38, description: `Take 32% less damage from other players. ${pvpOnly}` },
  },
  {
    id: "artifact-35",
    name: "Shieldheart of the Last Guardian",
    epithet: "Guardian's Oath",
    skill: { name: "Guardian's Oath", effect: "guard", value: 0.35, statBoostPct: 0.42, description: `Take 35% less damage from other players. ${pvpOnly}` },
  },
  {
    id: "artifact-36",
    name: "Robe of the Untouchable Sage",
    epithet: "Untouchable",
    skill: { name: "Untouchable", effect: "guard", value: 0.38, statBoostPct: 0.46, description: `Take 38% less damage from other players. ${pvpOnly}` },
  },
  {
    id: "artifact-37",
    name: "Sigil of the Warding Star",
    epithet: "Warding Star",
    skill: { name: "Warding Star", effect: "guard", value: 0.41, statBoostPct: 0.50, description: `Take 41% less damage from other players. ${pvpOnly}` },
  },
  {
    id: "artifact-38",
    name: "Plate of the Deathless Warden",
    epithet: "Deathless Ward",
    skill: { name: "Deathless Ward", effect: "guard", value: 0.43, statBoostPct: 0.55, description: `Take 43% less damage from other players. ${pvpOnly}` },
  },
  {
    id: "artifact-39",
    name: "Talisman of the Unyielding",
    epithet: "Unyielding",
    skill: { name: "Unyielding", effect: "guard", value: 0.45, statBoostPct: 0.60, description: `Take 45% less damage from other players. ${pvpOnly}` },
  },

  // ── Overwhelm (crit + damage) ─────────────────────────────────────────────
  {
    id: "artifact-40",
    name: "Heart of the Twin Suns",
    epithet: "Twin Suns",
    skill: { name: "Twin Suns", effect: "overwhelm", value: 0.40, statBoostPct: 0.30, description: `+20% critical strike chance and +20% damage in duels. ${pvpOnly}` },
  },
  {
    id: "artifact-41",
    name: "Crown of the Raging Cosmos",
    epithet: "Cosmic Fury",
    skill: { name: "Cosmic Fury", effect: "overwhelm", value: 0.44, statBoostPct: 0.34, description: `+22% critical strike chance and +22% damage in duels. ${pvpOnly}` },
  },
  {
    id: "artifact-42",
    name: "Relic of the Storm Eternal",
    epithet: "Storm Eternal",
    skill: { name: "Storm Eternal", effect: "overwhelm", value: 0.48, statBoostPct: 0.38, description: `+24% critical strike chance and +24% damage in duels. ${pvpOnly}` },
  },
  {
    id: "artifact-43",
    name: "Gauntlet of the Sundering Void",
    epithet: "Void Sunder",
    skill: { name: "Void Sunder", effect: "overwhelm", value: 0.52, statBoostPct: 0.42, description: `+26% critical strike chance and +26% damage in duels. ${pvpOnly}` },
  },
  {
    id: "artifact-44",
    name: "Sigil of the Crimson Eclipse",
    epithet: "Crimson Eclipse",
    skill: { name: "Crimson Eclipse", effect: "overwhelm", value: 0.56, statBoostPct: 0.46, description: `+28% critical strike chance and +28% damage in duels. ${pvpOnly}` },
  },
  {
    id: "artifact-45",
    name: "Mantle of the Raging Titan",
    epithet: "Titan's Wrath",
    skill: { name: "Titan's Wrath", effect: "overwhelm", value: 0.60, statBoostPct: 0.50, description: `+30% critical strike chance and +30% damage in duels. ${pvpOnly}` },
  },
  {
    id: "artifact-46",
    name: "Orb of the Final Dawn",
    epithet: "Final Dawn",
    skill: { name: "Final Dawn", effect: "overwhelm", value: 0.66, statBoostPct: 0.56, description: `+33% critical strike chance and +33% damage in duels. ${pvpOnly}` },
  },
  {
    id: "artifact-47",
    name: "Blade of the Broken Constellation",
    epithet: "Constellation Break",
    skill: { name: "Constellation Break", effect: "overwhelm", value: 0.70, statBoostPct: 0.62, description: `+35% critical strike chance and +35% damage in duels. ${pvpOnly}` },
  },
  {
    id: "artifact-48",
    name: "Crown of the Endless War",
    epithet: "Endless War",
    skill: { name: "Endless War", effect: "overwhelm", value: 0.74, statBoostPct: 0.68, description: `+37% critical strike chance and +37% damage in duels. ${pvpOnly}` },
  },
  {
    id: "artifact-49",
    name: "Relic of the Apocalypse Star",
    epithet: "Apocalypse Star",
    skill: { name: "Apocalypse Star", effect: "overwhelm", value: 0.80, statBoostPct: 0.75, description: `+40% critical strike chance and +40% damage in duels. ${pvpOnly}` },
  },
];

export function getArtifact(id?: string | null): Artifact | undefined {
  if (!id) return undefined;
  return ARTIFACTS.find(a => a.id === id);
}

export function randomArtifact(): Artifact {
  return ARTIFACTS[Math.floor(Math.random() * ARTIFACTS.length)];
}

export interface ArtifactPvpBonuses {
  critPct: number;
  lifestealPct: number;
  damagePct: number;
  guardPct: number;
  statBoostPct: number;
}

/** Combat bonuses an artifact grants — PvP only, applied nowhere else. */
export function artifactPvpBonuses(artifactId?: string | null): ArtifactPvpBonuses {
  const skill = getArtifact(artifactId)?.skill;
  const bonuses: ArtifactPvpBonuses = { critPct: 0, lifestealPct: 0, damagePct: 0, guardPct: 0, statBoostPct: 0 };
  if (!skill) return bonuses;
  bonuses.statBoostPct = skill.statBoostPct;
  switch (skill.effect) {
    case "lifesteal": bonuses.lifestealPct = skill.value; break;
    case "crit": bonuses.critPct = skill.value; break;
    case "damage": bonuses.damagePct = skill.value; break;
    case "guard": bonuses.guardPct = skill.value; break;
    case "overwhelm":
      bonuses.critPct = skill.value / 2;
      bonuses.damagePct = skill.value / 2;
      break;
  }
  return bonuses;
}
