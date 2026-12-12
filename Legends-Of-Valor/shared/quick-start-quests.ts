import type { QuestRewards } from "./schema";
import { QUEST_LADDER } from "./quest-ladder";

// A curated starter quest chain the admin can publish in one click instead of
// authoring custom quests. Quick-start quests are templates: every player can
// accept their own copy (unlike normal quests, which one player claims).
//
// The ladder itself lives in ./quest-ladder.ts: 100 quests in ten chapters,
// from a new hero's first tower win to the endgame "one million of everything"
// capstone.

export type QuickStartQuest = {
  title: string;
  description: string;
  rewards: QuestRewards;
};

export const QUICK_START_QUESTS: QuickStartQuest[] = QUEST_LADDER;
