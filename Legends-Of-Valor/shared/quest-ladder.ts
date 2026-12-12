import type { QuickStartQuest } from "./quick-start-quests";

// The full 100-quest starter ladder, chapter by chapter: from a brand-new
// hero's first tower win to the endgame "one million of everything" capstone.
//
// Rewards follow the same calibration as the procedural quest system
// (shared/pcg-templates.ts): a quest pays roughly 3-5x what grinding its own
// objectives would earn at that rank, and each chapter ends with the rank gate
// that unlocks the next one. Gold tracks battleGold(), training points track
// the cost of buying that power at 10 TP per stat point, and the rare
// currencies (runes, rubies, focused shards) stay scarce until the late tiers.

export const QUEST_LADDER: QuickStartQuest[] = [
  // ── Chapter 1 · First Steps (Novice → Apprentice) ───────────────────────────
  // 1
  {
    title: "A Hero's First Steps",
    description: "Win your first battle in the Mystic Tower. Speak to the tower keeper and climb the first floor.",
    rewards: { gold: 500, trainingPoints: 2 },
  },
  // 2
  {
    title: "Forager's Errand",
    description: "Gather resources in any wilderness zone — the Mountain Caverns, Enchanted Forest or Crystal Lake.",
    rewards: { gold: 750, trainingPoints: 2 },
  },
  // 3
  {
    title: "Tools of the Trade",
    description: "Equip a weapon and a piece of armor. Visit the Shop or your Inventory to gear up.",
    rewards: { gold: 1_000, trainingPoints: 3 },
  },
  // 4
  {
    title: "Voice in the Hall",
    description: "Join an existing guild or found your own in the Guild Hall.",
    rewards: { gold: 1_500, trainingPoints: 4, runes: 1 },
  },
  // 5
  {
    title: "Rising Reputation",
    description: "Reach the Apprentice rank and prove you belong among the realm's adventurers.",
    rewards: { gold: 2_500, trainingPoints: 5 },
  },
  // 6
  {
    title: "The Path Ahead",
    description: "Complete three challenges, tower floors or hunts to cement your legend.",
    rewards: { gold: 4_000, rubies: 1, trainingPoints: 6 },
  },
  // 7
  {
    title: "First Blood",
    description: "Win five battles in any wilderness zone or tower floor.",
    rewards: { gold: 5_500, trainingPoints: 8, soulShards: 10 },
  },
  // 8
  {
    title: "A Companion at Your Side",
    description: "Adopt a pet from the Pet Shop and set it as your companion.",
    rewards: { gold: 6_500, trainingPoints: 10, soulShards: 15, petExp: 50 },
  },
  // 9
  {
    title: "Hook, Line and Sinker",
    description: "Catch your first fish at Crystal Lake or the Coastal Village.",
    rewards: { gold: 7_500, trainingPoints: 10, soulShards: 20, runes: 1, petExp: 100 },
  },
  // 10
  {
    title: "The Artisan's Apprentice",
    description: "Craft your first item at the Skill Workshop.",
    rewards: { gold: 9_000, trainingPoints: 12, soulShards: 25, runes: 1 },
  },

  // ── Chapter 2 · Finding Your Feet (Initiate → Journeyman) ───────────────────
  // 11
  {
    title: "Climbing the Tower",
    description: "Reach floor 5 of the Mystic Tower.",
    rewards: { gold: 11_000, trainingPoints: 15, soulShards: 25 },
  },
  // 12
  {
    title: "A Place to Call Home",
    description: "Upgrade your camp to Base Tier 2 at your Base.",
    rewards: { gold: 13_000, trainingPoints: 16, soulShards: 30 },
  },
  // 13
  {
    title: "Honing the Body",
    description: "Train any single stat to 50 at your Base.",
    rewards: { gold: 15_000, trainingPoints: 18, soulShards: 35 },
  },
  // 14
  {
    title: "Twenty-Five Skirmishes",
    description: "Win 25 battles in any zone or tower floor.",
    rewards: { gold: 17_000, trainingPoints: 20, soulShards: 40, runes: 1 },
  },
  // 15
  {
    title: "The Menagerie",
    description: "Own three different pets at the same time.",
    rewards: { gold: 19_000, trainingPoints: 22, soulShards: 60, petExp: 300 },
  },
  // 16
  {
    title: "Master Angler",
    description: "Catch fish of five different rarities.",
    rewards: { gold: 21_000, trainingPoints: 24, soulShards: 80, petExp: 500 },
  },
  // 17
  {
    title: "Market Dealer",
    description: "Sell an item on the Auction House.",
    rewards: { gold: 23_000, trainingPoints: 26, soulShards: 100, focusedShards: 1 },
  },
  // 18
  {
    title: "Bounty Hunter",
    description: "Claim and complete a bounty on the Challenges page.",
    rewards: { gold: 25_000, trainingPoints: 28, soulShards: 120, runes: 2 },
  },
  // 19
  {
    title: "Into the Depths",
    description: "Clear a zone dungeon from the World Map.",
    rewards: { gold: 27_000, trainingPoints: 30, soulShards: 150, focusedShards: 1 },
  },
  // 20
  {
    title: "Initiate No More",
    description: "Reach the Journeyman rank.",
    rewards: { gold: 30_000, trainingPoints: 35, soulShards: 180, focusedShards: 2, runes: 3, rubies: 2 },
  },

  // ── Chapter 3 · The Journeyman's Road (Journeyman → Adept) ──────────────────
  // 21
  {
    title: "Tower of Ten",
    description: "Reach floor 10 of the Mystic Tower.",
    rewards: { gold: 34_000, trainingPoints: 40, soulShards: 220, focusedShards: 1 },
  },
  // 22
  {
    title: "Guild Work",
    description: "Contribute to a guild quest in the Guild Hall.",
    rewards: { gold: 38_000, trainingPoints: 45, soulShards: 260, focusedShards: 2 },
  },
  // 23
  {
    title: "Dungeon Delvers",
    description: "Clear floor 5 of the guild dungeon.",
    rewards: { gold: 42_000, trainingPoints: 50, soulShards: 300, focusedShards: 2, runes: 4 },
  },
  // 24
  {
    title: "Beyond the Veil",
    description: "Enter your first dimension portal from the Dimensions screen.",
    rewards: { gold: 47_000, trainingPoints: 55, soulShards: 350, focusedShards: 3, rubies: 1 },
  },
  // 25
  {
    title: "Path of the Adept",
    description: "Unlock a node in the Skill Tree.",
    rewards: { gold: 52_000, trainingPoints: 60, soulShards: 400, focusedShards: 3 },
  },
  // 26
  {
    title: "A Strange Mutation",
    description: "Obtain a pet with a mutation trait.",
    rewards: { gold: 58_000, trainingPoints: 65, soulShards: 450, focusedShards: 4, petExp: 800 },
  },
  // 27
  {
    title: "Elemental Attunement",
    description: "Apply an elemental infusion to one of your pets.",
    rewards: { gold: 64_000, trainingPoints: 70, soulShards: 500, focusedShards: 4, petExp: 1_000 },
  },
  // 28
  {
    title: "A Hundred Fights",
    description: "Win 100 battles.",
    rewards: { gold: 72_000, trainingPoints: 80, soulShards: 600, focusedShards: 5, runes: 6 },
  },
  // 29
  {
    title: "Banner Over the Zone",
    description: "Join a zone conquest with your guild.",
    rewards: { gold: 82_000, trainingPoints: 90, soulShards: 700, focusedShards: 5, rubies: 3 },
  },
  // 30
  {
    title: "The Adept's Oath",
    description: "Reach the Adept rank.",
    rewards: { gold: 95_000, trainingPoints: 110, soulShards: 850, focusedShards: 6, runes: 8, rubies: 4 },
  },

  // ── Chapter 4 · Steel and Shadow (Adept → Expert) ───────────────────────────
  // 31
  {
    title: "Raise the Barracks",
    description: "Recruit your first 100 soldiers at the Barracks.",
    rewards: { gold: 115_000, trainingPoints: 130, soulShards: 1_000, focusedShards: 7, runes: 10 },
  },
  // 32
  {
    title: "Rift Walker",
    description: "Clear a full dimension run.",
    rewards: { gold: 130_000, trainingPoints: 150, soulShards: 1_200, focusedShards: 8, runes: 12, rubies: 5 },
  },
  // 33
  {
    title: "Wound the Colossus",
    description: "Deal damage to a world boss from the World Map.",
    rewards: { gold: 145_000, trainingPoints: 165, soulShards: 1_400, focusedShards: 9, runes: 14 },
  },
  // 34
  {
    title: "Baptism of Fire",
    description: "Survive a match in the Hell Zone.",
    rewards: { gold: 160_000, trainingPoints: 180, soulShards: 1_600, focusedShards: 10, runes: 16 },
  },
  // 35
  {
    title: "Two Hundred and Fifty",
    description: "Win 250 battles.",
    rewards: { gold: 180_000, trainingPoints: 200, soulShards: 1_800, focusedShards: 11, runes: 18, rubies: 6 },
  },
  // 36
  {
    title: "Camp Tier Four",
    description: "Upgrade your camp to Base Tier 4.",
    rewards: { gold: 200_000, trainingPoints: 220, soulShards: 2_000, focusedShards: 12, runes: 20 },
  },
  // 37
  {
    title: "Shadow of Yourself",
    description: "Win a duel in the Shadow Echoes.",
    rewards: { gold: 225_000, trainingPoints: 245, soulShards: 2_300, focusedShards: 13, runes: 22 },
  },
  // 38
  {
    title: "Bloodline Awakening",
    description: "Unlock a genetic trait on the Traits page.",
    rewards: { gold: 250_000, trainingPoints: 270, soulShards: 2_600, focusedShards: 14, runes: 24, rubies: 7 },
  },
  // 39
  {
    title: "High Roller",
    description: "Win a wager at the Casino.",
    rewards: { gold: 280_000, trainingPoints: 300, soulShards: 3_000, focusedShards: 15, runes: 26 },
  },
  // 40
  {
    title: "The Expert's Blade",
    description: "Reach the Expert rank.",
    rewards: { gold: 320_000, trainingPoints: 340, soulShards: 3_400, focusedShards: 16, runes: 30, rubies: 8 },
  },

  // ── Chapter 5 · The Master's Path (Expert → Master) ─────────────────────────
  // 41
  {
    title: "Tower of Twenty-Two",
    description: "Reach floor 22 of the Mystic Tower.",
    rewards: { gold: 370_000, trainingPoints: 400, soulShards: 4_000, focusedShards: 18, runes: 34 },
  },
  // 42
  {
    title: "Guild Dungeon Floor 15",
    description: "Clear floor 15 of the guild dungeon.",
    rewards: { gold: 420_000, trainingPoints: 460, soulShards: 4_600, focusedShards: 20, runes: 38, rubies: 9 },
  },
  // 43
  {
    title: "Five Hundred Victories",
    description: "Win 500 battles.",
    rewards: { gold: 480_000, trainingPoints: 520, soulShards: 5_300, focusedShards: 22, runes: 42 },
  },
  // 44
  {
    title: "A Million in the Vault",
    description: "Hold 1,000,000 gold at once.",
    rewards: { gold: 550_000, trainingPoints: 600, soulShards: 6_000, focusedShards: 25, runes: 48 },
  },
  // 45
  {
    title: "Tournament Contender",
    description: "Place in the top three of a tournament.",
    rewards: { gold: 630_000, trainingPoints: 680, soulShards: 7_000, focusedShards: 28, runes: 54, rubies: 10 },
  },
  // 46
  {
    title: "Five Realms Crossed",
    description: "Clear five dimension runs.",
    rewards: { gold: 720_000, trainingPoints: 780, soulShards: 8_000, focusedShards: 31, runes: 60 },
  },
  // 47
  {
    title: "Pet Arena Champion",
    description: "Win ten Pet Arena matches.",
    rewards: { gold: 820_000, trainingPoints: 890, soulShards: 9_000, focusedShards: 34, runes: 66, petExp: 2_000 },
  },
  // 48
  {
    title: "The Black Market",
    description: "Make a purchase at the Black Market.",
    rewards: { gold: 940_000, trainingPoints: 1_000, soulShards: 10_000, focusedShards: 37, runes: 72 },
  },
  // 49
  {
    title: "Honoured Name",
    description: "Earn a title in the Honour Hall.",
    rewards: { gold: 1_070_000, trainingPoints: 1_150, soulShards: 11_500, focusedShards: 40, runes: 78, rubies: 12 },
  },
  // 50
  {
    title: "The Master's Mantle",
    description: "Reach the Master rank.",
    rewards: { gold: 1_200_000, trainingPoints: 1_300, soulShards: 13_000, focusedShards: 44, runes: 85, rubies: 15 },
  },

  // ── Chapter 6 · Legion and Legend (Master → Grandmaster) ────────────────────
  // 51
  {
    title: "Tower of Twenty-Eight",
    description: "Reach floor 28 of the Mystic Tower.",
    rewards: { gold: 1_400_000, trainingPoints: 1_500, soulShards: 15_000, focusedShards: 48, runes: 92 },
  },
  // 52
  {
    title: "Seven Realms",
    description: "Clear a run in all seven dimensions.",
    rewards: { gold: 1_600_000, trainingPoints: 1_700, soulShards: 17_000, focusedShards: 52, runes: 100, rubies: 16 },
  },
  // 53
  {
    title: "A Thousand Duels",
    description: "Win 1,000 battles.",
    rewards: { gold: 1_850_000, trainingPoints: 1_950, soulShards: 19_500, focusedShards: 57, runes: 110 },
  },
  // 54
  {
    title: "Legion Commander",
    description: "Command an army of 1,000 soldiers.",
    rewards: { gold: 2_100_000, trainingPoints: 2_200, soulShards: 22_000, focusedShards: 62, runes: 120 },
  },
  // 55
  {
    title: "Camp Tier Six",
    description: "Upgrade your camp to Base Tier 6.",
    rewards: { gold: 2_400_000, trainingPoints: 2_500, soulShards: 25_000, focusedShards: 68, runes: 132, rubies: 18 },
  },
  // 56
  {
    title: "Hell's Victor",
    description: "Win a match in the Hell Zone.",
    rewards: { gold: 2_700_000, trainingPoints: 2_800, soulShards: 28_000, focusedShards: 74, runes: 145 },
  },
  // 57
  {
    title: "Guild Dungeon Floor 20",
    description: "Clear floor 20 of the guild dungeon.",
    rewards: { gold: 3_000_000, trainingPoints: 3_150, soulShards: 31_000, focusedShards: 80, runes: 158, rubies: 20 },
  },
  // 58
  {
    title: "World Boss Slayer",
    description: "Land the killing blow on a world boss.",
    rewards: { gold: 3_350_000, trainingPoints: 3_500, soulShards: 34_500, focusedShards: 87, runes: 172 },
  },
  // 59
  {
    title: "Scholar's Quarter",
    description: "Complete 25% of the Valorpedia.",
    rewards: { gold: 3_750_000, trainingPoints: 3_900, soulShards: 38_500, focusedShards: 94, runes: 186, rubies: 22 },
  },
  // 60
  {
    title: "Grandmaster",
    description: "Reach the Grandmaster rank.",
    rewards: { gold: 4_200_000, trainingPoints: 4_400, soulShards: 43_000, focusedShards: 102, runes: 200, rubies: 25 },
  },

  // ── Chapter 7 · The Champion's Road (Grandmaster → Champion) ────────────────
  // 61
  {
    title: "Tower of Thirty-Two",
    description: "Reach floor 32 of the Mystic Tower.",
    rewards: { gold: 4_700_000, trainingPoints: 4_900, soulShards: 48_000, focusedShards: 110, runes: 216 },
  },
  // 62
  {
    title: "Two Thousand Blades",
    description: "Win 2,000 battles.",
    rewards: { gold: 5_200_000, trainingPoints: 5_400, soulShards: 53_000, focusedShards: 118, runes: 232, rubies: 28 },
  },
  // 63
  {
    title: "Fifty Million",
    description: "Hold 50,000,000 gold at once.",
    rewards: { gold: 5_800_000, trainingPoints: 6_000, soulShards: 59_000, focusedShards: 127, runes: 250 },
  },
  // 64
  {
    title: "Mythic Steel",
    description: "Equip a mythic-rarity weapon or piece of armor.",
    rewards: { gold: 6_500_000, trainingPoints: 6_700, soulShards: 66_000, focusedShards: 137, runes: 270, rubies: 30 },
  },
  // 65
  {
    title: "Guild Dungeon Floor 30",
    description: "Clear floor 30 of the guild dungeon.",
    rewards: { gold: 7_200_000, trainingPoints: 7_400, soulShards: 73_000, focusedShards: 147, runes: 290 },
  },
  // 66
  {
    title: "Heritage Rebirth",
    description: "Complete a Heritage Rebirth for permanent bonuses.",
    rewards: { gold: 8_000_000, trainingPoints: 8_200, soulShards: 81_000, focusedShards: 158, runes: 312, rubies: 33 },
  },
  // 67
  {
    title: "Tournament Champion",
    description: "Win a tournament outright.",
    rewards: { gold: 8_900_000, trainingPoints: 9_100, soulShards: 90_000, focusedShards: 170, runes: 336 },
  },
  // 68
  {
    title: "Zone Sovereign",
    description: "Hold a zone conquest for your guild.",
    rewards: { gold: 9_900_000, trainingPoints: 10_100, soulShards: 100_000, focusedShards: 183, runes: 362, rubies: 36 },
  },
  // 69
  {
    title: "Hundred Million",
    description: "Hold 100,000,000 gold at once.",
    rewards: { gold: 11_000_000, trainingPoints: 11_200, soulShards: 111_000, focusedShards: 197, runes: 390 },
  },
  // 70
  {
    title: "Champion's Crown",
    description: "Reach the Champion rank.",
    rewards: { gold: 12_200_000, trainingPoints: 12_500, soulShards: 123_000, focusedShards: 212, runes: 420, rubies: 40 },
  },

  // ── Chapter 8 · Overlord's Domain (Champion → Overlord) ─────────────────────
  // 71
  {
    title: "Tower of Thirty-Six",
    description: "Reach floor 36 of the Mystic Tower.",
    rewards: { gold: 13_500_000, trainingPoints: 14_000, soulShards: 136_000, focusedShards: 228, runes: 452 },
  },
  // 72
  {
    title: "Three Thousand Victories",
    description: "Win 3,000 battles.",
    rewards: { gold: 15_000_000, trainingPoints: 15_500, soulShards: 150_000, focusedShards: 245, runes: 486, rubies: 45 },
  },
  // 73
  {
    title: "Dimensional Mastery",
    description: "Clear 50 dimension runs.",
    rewards: { gold: 16_600_000, trainingPoints: 17_200, soulShards: 166_000, focusedShards: 264, runes: 524 },
  },
  // 74
  {
    title: "Hell Zone Veteran",
    description: "Win ten Hell Zone matches.",
    rewards: { gold: 18_400_000, trainingPoints: 19_000, soulShards: 184_000, focusedShards: 284, runes: 564, rubies: 50 },
  },
  // 75
  {
    title: "Half the Codex",
    description: "Complete 50% of the Valorpedia.",
    rewards: { gold: 20_300_000, trainingPoints: 21_000, soulShards: 203_000, focusedShards: 306, runes: 607 },
  },
  // 76
  {
    title: "Quarter Billion",
    description: "Hold 250,000,000 gold at once.",
    rewards: { gold: 22_400_000, trainingPoints: 23_200, soulShards: 224_000, focusedShards: 329, runes: 653, rubies: 55 },
  },
  // 77
  {
    title: "Grand Army",
    description: "Command an army of 10,000 soldiers.",
    rewards: { gold: 24_700_000, trainingPoints: 25_600, soulShards: 247_000, focusedShards: 354, runes: 702 },
  },
  // 78
  {
    title: "Camp Tier Eight",
    description: "Upgrade your camp to Base Tier 8.",
    rewards: { gold: 27_200_000, trainingPoints: 28_200, soulShards: 272_000, focusedShards: 381, runes: 755, rubies: 60 },
  },
  // 79
  {
    title: "Titan Slayer",
    description: "Defeat ten world bosses.",
    rewards: { gold: 30_000_000, trainingPoints: 31_000, soulShards: 300_000, focusedShards: 410, runes: 812 },
  },
  // 80
  {
    title: "Overlord Ascension",
    description: "Reach the Overlord rank.",
    rewards: { gold: 33_000_000, trainingPoints: 34_000, soulShards: 330_000, focusedShards: 441, runes: 873, rubies: 70 },
  },

  // ── Chapter 9 · Crown of the Ascendant (Overlord → Legend) ──────────────────
  // 81
  {
    title: "Tower of Forty-Two",
    description: "Reach floor 42 of the Mystic Tower.",
    rewards: { gold: 36_500_000, trainingPoints: 37_500, soulShards: 365_000, focusedShards: 475, runes: 940 },
  },
  // 82
  {
    title: "Four Thousand Battles",
    description: "Win 4,000 battles.",
    rewards: { gold: 40_000_000, trainingPoints: 41_000, soulShards: 400_000, focusedShards: 510, runes: 1_010, rubies: 80 },
  },
  // 83
  {
    title: "Half a Billion",
    description: "Hold 500,000,000 gold at once.",
    rewards: { gold: 44_000_000, trainingPoints: 45_000, soulShards: 440_000, focusedShards: 550, runes: 1_090 },
  },
  // 84
  {
    title: "Sovereign's Standard",
    description: "Reach the Sovereign rank.",
    rewards: { gold: 49_000_000, trainingPoints: 49_000, soulShards: 490_000, focusedShards: 600, runes: 1_180, rubies: 90 },
  },
  // 85
  {
    title: "Guild Dungeon Floor 40",
    description: "Clear floor 40 of the guild dungeon.",
    rewards: { gold: 54_000_000, trainingPoints: 54_000, soulShards: 540_000, focusedShards: 650, runes: 1_270 },
  },
  // 86
  {
    title: "Codex at Seventy-Five",
    description: "Complete 75% of the Valorpedia.",
    rewards: { gold: 60_000_000, trainingPoints: 60_000, soulShards: 600_000, focusedShards: 700, runes: 1_370, rubies: 100 },
  },
  // 87
  {
    title: "Ascendant",
    description: "Reach the Ascendant rank.",
    rewards: { gold: 66_000_000, trainingPoints: 66_000, soulShards: 660_000, focusedShards: 760, runes: 1_480, rubies: 110 },
  },
  // 88
  {
    title: "Heritage Master",
    description: "Complete five Heritage Rebirths.",
    rewards: { gold: 73_000_000, trainingPoints: 73_000, soulShards: 730_000, focusedShards: 830, runes: 1_600 },
  },
  // 89
  {
    title: "A Hundred Dimensions",
    description: "Clear 100 dimension runs.",
    rewards: { gold: 80_000_000, trainingPoints: 80_000, soulShards: 800_000, focusedShards: 900, runes: 1_730, rubies: 120 },
  },
  // 90
  {
    title: "Legend of the Realm",
    description: "Reach the Legend rank.",
    rewards: { gold: 100_000_000, trainingPoints: 100_000, soulShards: 1_000_000, focusedShards: 1_050, runes: 2_000, rubies: 150 },
  },

  // ── Chapter 10 · Immortal (Legend → Mythical Legend) ────────────────────────
  // 91
  {
    title: "Tower of Fifty",
    description: "Clear floor 50, the summit of the Mystic Tower.",
    rewards: { gold: 140_000_000, trainingPoints: 130_000, soulShards: 1_100_000, focusedShards: 1_200, runes: 2_400, rubies: 160 },
  },
  // 92
  {
    title: "Five Thousand Victories",
    description: "Win 5,000 battles.",
    rewards: { gold: 160_000_000, trainingPoints: 160_000, soulShards: 1_250_000, focusedShards: 1_400, runes: 2_900, rubies: 180 },
  },
  // 93
  {
    title: "Billionaire",
    description: "Hold 1,000,000,000 gold at once.",
    rewards: { gold: 190_000_000, trainingPoints: 200_000, soulShards: 1_450_000, focusedShards: 1_650, runes: 3_400, rubies: 200 },
  },
  // 94
  {
    title: "Codex Complete",
    description: "Complete 100% of the Valorpedia.",
    rewards: { gold: 220_000_000, trainingPoints: 240_000, soulShards: 1_700_000, focusedShards: 1_950, runes: 4_000, rubies: 230 },
  },
  // 95
  {
    title: "Mythic",
    description: "Reach the Mythic rank.",
    rewards: { gold: 260_000_000, trainingPoints: 290_000, soulShards: 2_000_000, focusedShards: 2_300, runes: 4_700, rubies: 260 },
  },
  // 96
  {
    title: "Mythical Legend",
    description: "Reach the Mythical Legend rank, the summit of the ladder.",
    rewards: { gold: 310_000_000, trainingPoints: 350_000, soulShards: 2_350_000, focusedShards: 2_700, runes: 5_500, rubies: 300 },
  },
  // 97
  {
    title: "First Prestige",
    description: "Complete a prestige cycle on the Prestige page and begin again as a Novice.",
    rewards: { gold: 370_000_000, trainingPoints: 420_000, soulShards: 2_750_000, focusedShards: 3_200, runes: 6_400, rubies: 350 },
  },
  // 98
  {
    title: "Return of the Legend",
    description: "Climb back to the Legend rank after a prestige.",
    rewards: { gold: 440_000_000, trainingPoints: 500_000, soulShards: 3_200_000, focusedShards: 3_800, runes: 7_500, rubies: 400 },
  },
  // 99
  {
    title: "The Final Rung",
    description: "Reach Mythical Legend again after a prestige and hold 100,000,000 gold.",
    rewards: { gold: 520_000_000, trainingPoints: 600_000, soulShards: 3_800_000, focusedShards: 4_500, runes: 8_800, rubies: 500 },
  },
  // 100 — the capstone: the whole ladder's grind distilled into one objective.
  {
    title: "Mythic Immortal: One Million of Everything",
    description:
      "Reach the Mythic rank, then hold one million of everything at once: 1,000,000 gold, " +
      "1,000,000 soul shards, 1,000,000 focused shards, 1,000,000 training points and 1,000,000 runes.",
    rewards: {
      gold: 1_000_000_000,
      rubies: 5_000,
      soulShards: 5_000_000,
      focusedShards: 50_000,
      trainingPoints: 2_000_000,
      runes: 50_000,
      petExp: 10_000_000,
    },
  },
];
