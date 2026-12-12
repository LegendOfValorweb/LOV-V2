import type { QuestRewards } from "./schema";

// A curated starter quest chain the admin can publish in one click instead of
// authoring custom quests. Quick-start quests are templates: every player can
// accept their own copy (unlike normal quests, which one player claims).

export type QuickStartQuest = {
  title: string;
  description: string;
  rewards: QuestRewards;
};

export const QUICK_START_QUESTS: QuickStartQuest[] = [
  {
    title: "A Hero's First Steps",
    description: "Win your first battle in the Mystic Tower. Speak to the tower keeper and climb the first floor.",
    rewards: { gold: 500, trainingPoints: 2 },
  },
  {
    title: "Forager's Errand",
    description: "Gather resources in any wilderness zone — the Mountain Caverns, Enchanted Forest or Crystal Lake.",
    rewards: { gold: 750, trainingPoints: 2 },
  },
  {
    title: "Tools of the Trade",
    description: "Equip a weapon and a piece of armor. Visit the Shop or your Inventory to gear up.",
    rewards: { gold: 1_000, trainingPoints: 3 },
  },
  {
    title: "Voice in the Hall",
    description: "Join an existing guild or found your own in the Guild Hall.",
    rewards: { gold: 1_500, trainingPoints: 4, runes: 1 },
  },
  {
    title: "Rising Reputation",
    description: "Reach the Apprentice rank and prove you belong among the realm's adventurers.",
    rewards: { gold: 2_500, trainingPoints: 5 },
  },
  {
    title: "The Path Ahead",
    description: "Complete three challenges, tower floors or hunts to cement your legend.",
    rewards: { gold: 4_000, rubies: 1, trainingPoints: 6 },
  },
];
