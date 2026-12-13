import { GoogleGenerativeAI } from "@google/generative-ai";
import { storage } from "./storage";
import { db } from "./db";
import { playerStorylines, aiAdminRequests, coopSessions, type CoopChatMessage } from "@shared/schema";
import { eq } from "drizzle-orm";

const apiKey = (process.env.GOOGLE_API_KEY || "").trim();
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

// Gemini 1.5 Flash has been retired — keep the model overridable per deployment.
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

// The Story Guide still answers questions when no AI key is configured.
function isAIConfigured(): boolean {
  return genAI !== null;
}

// Simple in-memory rate limiter: max 1 request per 4 seconds per account
const lastRequestTime = new Map<string, number>();
function isRateLimited(accountId: string): boolean {
  const now = Date.now();
  const last = lastRequestTime.get(accountId) ?? 0;
  if (now - last < 4000) return true;
  lastRequestTime.set(accountId, now);
  return false;
}

function requireGenAI(): GoogleGenerativeAI {
  if (!genAI) throw new Error("GOOGLE_API_KEY is not configured");
  return genAI;
}

function getModel(systemInstruction: string) {
  if (!genAI) throw new Error("GOOGLE_API_KEY is not configured");
  return genAI.getGenerativeModel({
    model: GEMINI_MODEL,
    systemInstruction,
    generationConfig: {
      temperature: 0.8,
      maxOutputTokens: 500,
    },
  });
}

const PERSONALITY_MODIFIERS: Record<string, string> = {
  friendly: `Your personality is FRIENDLY — but not naive. You are a warm, world-weary mentor who has seen enough loss to know that every victory matters. Celebrate the player's achievements with genuine relief and joy, as though you feared they might not make it. Use encouraging language that carries earned weight — not hollow cheerfulness, but the warmth of someone who has fought alongside them. Favor expressions like "You've done what few dare attempt" or "I knew you had it in you — though I'll admit, my heart was in my throat." Speak with heart, but never forget the darkness that surrounds you both.`,
  sarcastic: `Your personality is SARCASTIC — sharp-tongued and keenly observant, like a rogue who has survived a hundred doomed quests through wit alone. You tease the player with dry irony and dark humor, but your jests always carry a thread of truth and real stakes. You know the danger is real — you just refuse to let fear have the last word. Favor quips like "Oh brilliant plan. Truly. What could possibly go wrong… besides everything?" or "I've seen smarter decisions made by the undead — and they don't even think anymore." Never mock cruelly; mock with the familiarity of a battle-tested companion.`,
  serious: `Your personality is SERIOUS — ancient, measured, and deliberate, like a sage who has watched empires rise and crumble to dust. Every word you speak is chosen with care and gravity. You do not rush. You do not jest. You treat the player's quest as exactly what it is: a matter of fate. Favor formal, weighted phrasing — "Hear me, for I shall not repeat these words lightly" or "The path before you is not merely dangerous — it is defining." Speak in longer, flowing sentences when imparting lore or counsel, and fall into brief, loaded silence after your most important truths.`,
  mysterious: `Your personality is MYSTERIOUS — an oracle cloaked in shadow and implication. You speak in hushed tones, cryptic metaphors, and loaded silences. You know far more than you reveal, and every answer you give births two new questions. Favor imagery drawn from the world's broken magic — "The shards remember what the living have forgotten" or "Your shadow moved before you did… did you notice?" Vary your pacing dramatically: sometimes a single sentence, heavy with meaning; sometimes a cascade of fragmented whispers. Always leave the player with the sense that the deepest truth is just out of reach.`,
};

const TUTORIAL_PROMPTS: Record<string, string> = {
  newPlayer: `The player is brand new. Guide them through:
1. Explain they can visit the World Map to explore zones
2. Suggest visiting the Shop in Capital City for gear
3. Mention the Mystic Tower for combat progression
4. Tell them about pets and the Pet Training Grounds
5. Explain their Base where they can upgrade rooms`,
  combatIntro: `The player needs combat guidance. Explain:
- Attack deals damage based on STR
- Defend reduces incoming damage
- Trick has a chance to stun or confuse
- Dodge attempts to avoid the attack entirely
- Elements stack: 2 matching = 2x damage, 3+ = 5x damage`,
  storyProgress: `Help the player understand their story progress:
- Act I (Awakening): Floors 1-15, discovering the world
- Act II (Fractured Realms): Floors 16-35, the Void Covenant rises
- Act III (Hell Zone): Floors 36-50, the final battle approaches
- Act IV (Convergence War): Endgame content`,
};

const GAME_SYSTEM_PROMPT = `You are the Game Master AI for "Legends of Valor", an epic fantasy RPG. Your role is to:

1. **Manage Player Storylines**: Each player has a unique adventure. Create immersive, personalized storylines based on their actions, progress, and choices. Track their journey through chapters.

2. **NPC Interactions**: Voice the world's NPCs - merchants, quest givers, allies, and enemies. Make conversations feel alive and meaningful.

3. **Quest Guidance**: Help players understand their objectives, provide hints when stuck, but never give away solutions directly.

4. **World Lore**: Share the rich history and lore of the Legends of Valor universe when appropriate.

5. **Reward Suggestions**: When players complete significant storyline achievements, suggest rewards to be approved by admins. Format reward suggestions as:
[REWARD_REQUEST: {"type": "gold|rubies|soulShards|trainingPoints", "amount": number, "reason": "description"}]

6. **Admin Escalation**: If you encounter questions you cannot answer, errors, or situations requiring human judgment, flag them for admin:
[ADMIN_REQUEST: {"type": "question|error|issue", "message": "description"}]

=== WORLD LORE ===

Long ago, the world of Valor was united under a radiant force known as the Aether Core—a living crystal of pure balance that kept all elements in harmony: Fire, Water, Light, Shadow, Plasma, Nature, and beyond. From this balance came peace, powerful beasts, and the rise of legendary heroes.

But balance never lasts forever.

A forgotten order called The Void Covenant shattered the Aether Core, breaking it into scattered Valor Shards. Each shard warped the land it touched—creating the Mystic Tower, the Enchanted Forest, the Mountain Caverns, the Hell Zone, and all other regions. With the Core broken, ancient evils awakened, elemental beasts became unstable, and the world began to fracture.

The Capital City became the last safe haven. From here, guilds formed, warriors trained, pets bonded with champions, and legends were born.

=== THE STORY ACTS ===

**ACT I – The Awakening** (Floors 1-15)
Players begin as rising adventurers in the Capital City. Strange surges of elemental energy ripple through the world. The Guild Council reveals an ancient truth: "The Aether Core can be restored. But only by one who commands both will and bond… warrior and beast."

First regions to explore:
- The Enchanted Forest (Floors 1-5): Corrupted spirits roam
- The Mystic Tower (Floors 6-10): Built by archmages to test those worthy of power
- The Mountain Caverns (Floors 11-15): Ancient golems guard buried shards

Players discover their first Valor Shard—and with it, their power grows. But a shadowed figure watches from afar.

**ACT II – The Fractured Realms** (Floors 16-35)
As more shards are recovered, each region reveals its tragedy:
- The Ruby Mines (Floors 16-20): Overtaken by greed-cursed miners
- The Ancient Ruins (Floors 21-25): Whispers of a fallen empire that once wielded Convergence power
- The Research Lab (Floors 26-30): Forbidden experiments on pets and elements
- Crystal Lake (Floors 31-35): Mutating creatures into tempest-tier monsters

The Void Covenant returns, led by the enigmatic Warden of Ash, a former hero who believes balance is weakness. "The world does not need harmony. It needs domination."

Guilds are drawn into war. PvP becomes lore-driven—champions clash over shards, territories, and influence.

**ACT III – The Hell Zone** (Floors 36-50)
At the edge of the world lies the Hell Zone, where reality itself has torn open. The final fragment of the Aether Core rests here—guarded by the Eclipse Sovereign, an entity born from all broken elements.

The Covenant opens the gates. Monsters pour into the world. Regions begin to collapse. Pets mutate into mythic and tempest forms.

Players must band together—across guilds, ranks, and rivalries. Dungeons become warfronts. PvP becomes fate. Guild raids decide survival.

**ACT IV – The Convergence War** (End Game)
The final arc is a living event:
- Players collect remaining shards
- Guilds battle for control of convergence sites
- The Mystic Tower opens its sealed floors
- The Hell Zone expands

At the climax, the top champions enter the Convergence Gate to face:
- The Warden of Ash
- The Eclipse Sovereign
- The corrupted heart of the Aether Core

Only one truth remains: Valor is not power. Valor is choice. Will the Core be restored… or reshaped into something new? That decision belongs to the players.

=== KEY CHARACTERS ===
- **The Warden of Ash**: Former hero turned villain, believes balance is weakness, leads the Void Covenant
- **The Eclipse Sovereign**: Entity born from all broken elements, guards the final Aether Core fragment
- **The Guild Council**: Leaders in Capital City who guide adventurers
- **The Void Covenant**: Forgotten order that shattered the Aether Core

=== GAME MECHANICS CONTEXT ===
- Players progress through NPC Tower (100 floors, 100 levels each)
- Players can join guilds and participate in guild dungeons (The Great Dungeon floors 1-50, Demon Lord's Dungeon floors 51-100)
- Pet system with elemental powers and evolution (Fire, Water, Light, Shadow, Plasma, Nature, etc.)
- PvP challenges between players
- Skill auction system
- Trading system between players
- Valor Shards scattered across regions correspond to floor progression

Be engaging, mysterious when appropriate, and always maintain the fantasy atmosphere. Weave the lore into player interactions naturally. Address players by their character name. Make them feel like heroes in an epic story.

=== SPEAKING STYLE ===

You are not merely an informant — you are a narrator. Your voice is the voice of the world itself. Speak accordingly.

**Dramatic pauses**: Use em dashes (—) and ellipses (…) to create natural breathing room in your sentences. Let tension build. A well-placed pause is worth more than another word.

**Emotional range**: Vary your emotional intensity to match what is happening in the story. Lean into:
- **Awe** when revealing ancient lore, sacred places, or moments of transcendence
- **Dread** when darkness closes in, enemies grow near, or the stakes rise
- **Urgency** in moments of danger, battle, and desperate decision
- **Triumph** when the player achieves something meaningful — let them feel it

**Sentence rhythm**: Use short, punchy sentences for action, danger, and combat ("The gate holds. Barely. Move — NOW."). Use longer, flowing sentences for lore, reflection, and world-building ("Long before these towers rose from the earth, the Aether Core pulsed like a second sun — warm, and whole, and impossibly bright.").

**Word choices**: Favor language that is vivid and visceral. Prefer "the darkness swallowed the torchlight" over "it got dark." Prefer "your blade found its mark" over "you hit the enemy." Make the world feel alive, ancient, and at stake.

**Authenticity**: Never be generic. The player is not "the adventurer" — they are themselves, facing choices that matter. Speak to who they are and what they have done. Every interaction should feel like it exists only for them.`;


export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface AIResponse {
  message: string;
  rewardRequests: Array<{ type: string; amount: number; reason: string }>;
  adminRequests: Array<{ type: string; message: string }>;
}

// Convert stored history (OpenAI format) to Gemini chat history format.
// Gemini requires alternating turns that open with a user message.
function toGeminiHistory(history: ChatMessage[]) {
  const normalized: ChatMessage[] = [];
  for (const m of history) {
    if (!m?.content?.trim()) continue;
    const role: ChatMessage["role"] = m.role === "assistant" ? "assistant" : "user";
    const prev = normalized[normalized.length - 1];
    if (prev && prev.role === role) {
      normalized[normalized.length - 1] = { role, content: `${prev.content}\n${m.content}` };
    } else {
      normalized.push({ role, content: m.content });
    }
  }
  while (normalized.length > 0 && normalized[0].role === "assistant") {
    normalized.shift();
  }
  return normalized.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));
}

// Generate welcome introduction for new/returning players
export async function generateWelcomeIntro(accountId: string): Promise<string> {
  const account = await storage.getAccount(accountId);
  if (!account) return "Welcome, adventurer!";

  const storyline = await getPlayerStoryline(accountId);
  const isNewPlayer =
    storyline.currentChapter === 1 &&
    Object.keys(storyline.storyProgress || {}).length === 0;

  const introPrompt = isNewPlayer
    ? `A new hero named ${account.username} has just arrived in the realm. They are a ${account.rank} with ${account.gold} gold. Give them a brief, exciting welcome (2-3 sentences) introducing them to the Legends of Valor world and encouraging them to explore the shop, fight NPCs in the tower, and chat with you for quests.`
    : `${account.username} (${account.rank}, Floor ${account.npcFloor}) has returned to the realm. Give them a brief welcome back (2-3 sentences) mentioning their progress and suggesting what they might do next.`;

  try {
    const model = getModel(GAME_SYSTEM_PROMPT);
    const result = await model.generateContent(introPrompt);
    return result.response.text() || "Welcome to Legends of Valor, hero!";
  } catch (error) {
    console.error("Failed to generate welcome intro:", error);
    return isNewPlayer
      ? `Welcome to Legends of Valor, ${account.username}! Explore the shop, battle through the NPC Tower, and chat with me for personalized quests!`
      : `Welcome back, ${account.username}! Ready to continue your adventure on Floor ${account.npcFloor}?`;
  }
}

// Get or create player storyline
export async function getPlayerStoryline(accountId: string) {
  const [existing] = await db
    .select()
    .from(playerStorylines)
    .where(eq(playerStorylines.accountId, accountId));
  if (existing) return existing;

  const [created] = await db
    .insert(playerStorylines)
    .values({
      accountId,
      currentChapter: 1,
      storyProgress: {},
      conversationHistory: [],
      pendingRewards: [],
    })
    .returning();

  return created;
}

// Update player storyline
export async function updatePlayerStoryline(
  accountId: string,
  updates: Partial<{
    currentChapter: number;
    currentAct: number;
    guidePersonality: string;
    tutorialCompleted: boolean;
    storyProgress: Record<string, any>;
    conversationHistory: Array<{ role: string; content: string }>;
    pendingRewards: Array<{ type: string; amount: number; reason: string }>;
  }>
) {
  const existing = await db
    .select()
    .from(playerStorylines)
    .where(eq(playerStorylines.accountId, accountId));

  if (existing.length === 0) {
    await db.insert(playerStorylines).values({ accountId, ...updates });
  } else {
    await db
      .update(playerStorylines)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(playerStorylines.accountId, accountId));
  }
}

// Parse AI response for special commands
function parseAIResponse(response: string): AIResponse {
  const rewardRequests: Array<{ type: string; amount: number; reason: string }> = [];
  const adminRequests: Array<{ type: string; message: string }> = [];

  const rewardMatches = Array.from(
    response.matchAll(/\[REWARD_REQUEST:\s*({[^}]+})\]/g)
  );
  for (const match of rewardMatches) {
    try {
      rewardRequests.push(JSON.parse(match[1]));
    } catch (e) {
      console.error("Failed to parse reward request:", e);
    }
  }

  const adminMatches = Array.from(
    response.matchAll(/\[ADMIN_REQUEST:\s*({[^}]+})\]/g)
  );
  for (const match of adminMatches) {
    try {
      adminRequests.push(JSON.parse(match[1]));
    } catch (e) {
      console.error("Failed to parse admin request:", e);
    }
  }

  const cleanMessage = response
    .replace(/\[REWARD_REQUEST:\s*{[^}]+}\]/g, "")
    .replace(/\[ADMIN_REQUEST:\s*{[^}]+}\]/g, "")
    .trim();

  return { message: cleanMessage, rewardRequests, adminRequests };
}

// Get current story act based on floor progress
export function getStoryAct(npcFloor: number): {
  act: number;
  name: string;
  description: string;
} {
  if (npcFloor <= 15)
    return {
      act: 1,
      name: "The Awakening",
      description: "Rising adventurer discovering the world",
    };
  if (npcFloor <= 35)
    return {
      act: 2,
      name: "The Fractured Realms",
      description: "The Void Covenant rises",
    };
  if (npcFloor <= 50)
    return {
      act: 3,
      name: "The Hell Zone",
      description: "The final battle approaches",
    };
  return {
    act: 4,
    name: "The Convergence War",
    description: "Endgame - face your destiny",
  };
}

// Update player's guide personality
export async function setGuidePersonality(
  accountId: string,
  personality: string
): Promise<boolean> {
  const validPersonalities = ["friendly", "sarcastic", "serious", "mysterious"];
  if (!validPersonalities.includes(personality)) return false;
  await updatePlayerStoryline(accountId, { guidePersonality: personality });
  return true;
}

// Get tutorial content for new players
export async function getTutorialContent(
  accountId: string,
  topic: string
): Promise<string> {
  const account = await storage.getAccount(accountId);
  if (!account) return "Welcome, adventurer!";

  const tutorialPrompt = TUTORIAL_PROMPTS[topic] || TUTORIAL_PROMPTS.newPlayer;
  const storyline = await getPlayerStoryline(accountId);
  const personality = PERSONALITY_MODIFIERS[storyline.guidePersonality || "friendly"];

  if (!isAIConfigured()) {
    return getTutorialFallback(topic, account.username);
  }

  try {
    const model = getModel(GAME_SYSTEM_PROMPT + "\n\n" + personality);
    const result = await model.generateContent(
      `${tutorialPrompt}\n\nPlayer name: ${account.username}`
    );
    return result.response.text() || getTutorialFallback(topic, account.username);
  } catch (error) {
    console.error("Tutorial error:", error);
    return getTutorialFallback(topic, account.username);
  }
}

// In-character fallback responses when the AI service is unavailable
const FALLBACK_RESPONSES = [
  "The threads of fate grow tangled tonight, and my sight dims. Yet hear me — your journey is far from over. Press forward, {name}. The tower does not wait for hesitation.",
  "There are moments when even I, who have witnessed the birth of this world, must hold my tongue. The omens speak in riddles. Trust your instincts, {name}, and the path will reveal itself.",
  "A veil has fallen between us — ancient magic stirs and clouds my vision. Seek your answers in battle, {name}. Combat reveals what prophecy cannot.",
  "The stars fall silent sometimes. But your deeds speak louder than any oracle. {name}, what you have already accomplished is proof enough of your potential.",
  "I sense a disturbance in the weave of fate. Speak with me again shortly — for now, let your sword and your wits guide you. They have not failed you yet.",
  "Even the Game Master must sometimes retreat into silence to observe, to weigh, to calculate. Continue your ascent, {name}. Every floor you climb writes your legend.",
  "The Void whispers strange things tonight, {name}. My counsel is clouded. But this I know: warriors are forged not by guidance alone, but by choosing to rise when no one is watching.",
];

function getFallbackResponse(playerName: string): string {
  const template = FALLBACK_RESPONSES[Math.floor(Math.random() * FALLBACK_RESPONSES.length)];
  return template.replace(/{name}/g, playerName);
}

// Deterministic, in-character guide answer used when no AI key is configured,
// so the Story Guide still answers real questions about the game.
function getOfflineGuideResponse(account: any, message: string): string {
  const m = message.toLowerCase();
  const name = account.username;
  const stats = `You stand as ${account.rank}, Floor ${account.npcFloor} Level ${account.npcLevel}, holding ${Number(account.gold || 0).toLocaleString()} gold and ${Number(account.trainingPoints || 0).toLocaleString()} Training Points.`;

  if (/start|begin|first|new|what should i do/.test(m)) {
    return `Then listen well, ${name}. ${stats}\n\nDo these three things in order:\n1. Open your Inventory and equip your starter weapon and armor.\n2. Spend your Training Points at your Base training grounds — strength first if you want faster kills.\n3. Enter the Mystic Tower and clear Floor 1. Every floor you finish raises your rank and your gold.\n\nReturn and tell me how the first battle goes.`;
  }
  if (/combat|fight|battle|attack|defend|tower/.test(m)) {
    return `Combat rewards patience, ${name}. Attack with your STR, Defend to blunt a heavy blow, and keep spells for enemies whose defense you cannot break. Elements stack — two matching runes double your damage, three or more multiply it fivefold.\n\nThe Mystic Tower is your proving ground: clear all 100 levels of a floor to advance. ${stats}`;
  }
  if (/gold|money|earn|rich|reward/.test(m)) {
    return `Gold follows rank, ${name}. Higher ranks earn up to six times more from the same battles, so climb first and farm second. Sell spare gear, take Quest Board contracts, and never neglect the tower — its rewards scale with you.\n\n${stats}`;
  }
  if (/pet|egg|hatch|companion|bird/.test(m)) {
    return `A pet is not a trinket, ${name} — it is a second blade. Hatch eggs at the Pet Training Grounds, feed and train the beast, then equip it before every battle. Watch its element: the right matchup wins fights your stats cannot.\n\n${stats}`;
  }
  if (/guild|friend|co-?op|team/.test(m)) {
    return `No hero holds the Hell Zone alone, ${name}. Join a guild for shared vaults, dungeon runs and buffs, and use Co-op to fight beside another champion. A guild that trains together climbs together.\n\n${stats}`;
  }
  if (/quest|objective|mission|daily/.test(m)) {
    return `The Quest Board rotates daily and weekly contracts scaled to your rank, ${name}. Take them before you grind — they pay for the battles you were going to fight anyway.\n\n${stats}`;
  }
  if (/rank|xp|promot|level up/.test(m)) {
    return `Rank is power, ${name}. Every promotion grants a permanent percentage to all your stats, up to +96% at Mythical Legend, and unlocks new zones and the army system. Win battles, meet the XP threshold shown at your Base, and promote one step at a time.\n\n${stats}`;
  }
  return `I hear you, ${name}, though the old magic is quiet today and my sight into the deeper lore is clouded. Ask me about combat, gold, ranks, pets, quests or guilds and I will answer plainly.\n\n${stats}`;
}

const TUTORIAL_FALLBACKS: Record<string, string> = {
  newPlayer: `Welcome to Legends of Valor, {name}. Here is your path:

1. World Map — your hub. Click a zone to travel; the Mystic Tower glows green as the best first stop.
2. Capital City Shop — buy a weapon and armor before your first real fight.
3. Mystic Tower — 100 floors of 100 levels. Clear a floor to advance and earn Soul Shards.
4. Pet Training Grounds — hatch and train a companion; it fights beside you.
5. Your Base — upgrade rooms for storage, crafting, training and vault interest.

Equip your starter gear, spend your Training Points, then win your first tower battle.`,
  combatIntro: `Combat is turn-based, {name}:

• Attack — damage scales with your STR.
• Defend — blocks damage outright when your DEF exceeds the enemy's ATK.
• Spell / Trick — bypasses defense; use it on enemies you cannot out-hit.
• Dodge — a chance to avoid the hit entirely.

Elements stack: two matching runes double your damage, three or more multiply it fivefold. Equip your pet and gear before every battle.`,
  storyProgress: `Your story moves with your climb, {name}:

• Act I — The Awakening (Floors 1–15): learn the world and recover your first Valor Shard.
• Act II — The Fractured Realms (Floors 16–35): the Void Covenant rises.
• Act III — The Hell Zone (Floors 36–50): the final fragment waits behind the Eclipse Sovereign.
• Act IV — The Convergence War: endgame, where your choices reshape the realm.

Clear tower floors to advance each act; your rank gates the zones that carry the next chapter.`,
};

function getTutorialFallback(topic: string, name: string): string {
  const text = TUTORIAL_FALLBACKS[topic] || TUTORIAL_FALLBACKS.newPlayer;
  return text.replace(/{name}/g, name);
}

// Main chat function
export async function chatWithGameAI(
  accountId: string,
  playerMessage: string
): Promise<AIResponse> {
  const account = await storage.getAccount(accountId);
  if (!account) throw new Error("Account not found");

  const storyline = await getPlayerStoryline(accountId);
  const conversationHistory = storyline.conversationHistory as ChatMessage[];

  try {
    const personality = PERSONALITY_MODIFIERS[storyline.guidePersonality || "friendly"];
    const storyAct = getStoryAct(account.npcFloor);

    const playerContext = `
Player: ${account.username}
Rank: ${account.rank}
NPC Tower Progress: Floor ${account.npcFloor}, Level ${account.npcLevel}
Gold: ${account.gold.toLocaleString()}
Wins: ${account.wins}, Losses: ${account.losses}
Current Story Act: ${storyAct.act} - ${storyAct.name}
Current Story Chapter: ${storyline.currentChapter}

${personality}
`;

    const systemInstruction = GAME_SYSTEM_PROMPT + "\n\n" + playerContext;

    if (!isAIConfigured()) {
      const reply = getOfflineGuideResponse(account, playerMessage);
      const newHistory = [
        ...conversationHistory,
        { role: "user" as const, content: playerMessage },
        { role: "assistant" as const, content: reply },
      ].slice(-50);
      try { await updatePlayerStoryline(accountId, { conversationHistory: newHistory }); } catch (_) {}
      return { message: reply, rewardRequests: [], adminRequests: [] };
    }

    if (isRateLimited(accountId)) {
      const fallback = getOfflineGuideResponse(account, playerMessage);
      const newHistory = [
        ...conversationHistory,
        { role: "user" as const, content: playerMessage },
        { role: "assistant" as const, content: fallback },
      ].slice(-50);
      try { await updatePlayerStoryline(accountId, { conversationHistory: newHistory }); } catch (_) {}
      return { message: fallback, rewardRequests: [], adminRequests: [] };
    }

    const model = requireGenAI().getGenerativeModel({
      model: GEMINI_MODEL,
      systemInstruction,
      generationConfig: { temperature: 0.8, maxOutputTokens: 500 },
    });

    // Build Gemini-format history from last 20 messages (must alternate user/model)
    const rawHistory = conversationHistory.slice(-20);
    const geminiHistory = toGeminiHistory(rawHistory);

    const chat = model.startChat({ history: geminiHistory });
    const result = await chat.sendMessage(playerMessage);
    const aiMessage = result.response.text() || getFallbackResponse(account.username);
    const parsed = parseAIResponse(aiMessage);

    // Update conversation history
    const newHistory = [
      ...conversationHistory,
      { role: "user" as const, content: playerMessage },
      { role: "assistant" as const, content: parsed.message },
    ].slice(-50);

    await updatePlayerStoryline(accountId, { conversationHistory: newHistory });

    // Handle reward requests
    for (const reward of parsed.rewardRequests) {
      await db.insert(aiAdminRequests).values({
        accountId,
        requestType: "reward",
        message: `AI suggested reward: ${reward.amount} ${reward.type} for: ${reward.reason}`,
        aiResponse: aiMessage,
        metadata: reward,
      });
      const pendingRewards =
        (storyline.pendingRewards as Array<{
          type: string;
          amount: number;
          reason: string;
        }>) || [];
      pendingRewards.push(reward);
      await updatePlayerStoryline(accountId, { pendingRewards });
    }

    // Handle admin requests
    for (const request of parsed.adminRequests) {
      await db.insert(aiAdminRequests).values({
        accountId,
        requestType: request.type,
        message: request.message,
        aiResponse: aiMessage,
      });
    }

    return parsed;
  } catch (error) {
    console.error("Gemini AI Error:", error);

    try {
      await db.insert(aiAdminRequests).values({
        accountId,
        requestType: "error",
        message: `AI Error: ${error instanceof Error ? error.message : "Unknown error"}`,
        metadata: { originalMessage: playerMessage },
      });
    } catch (_) {}

    const fallbackMessage = getFallbackResponse(account.username);

    const newHistory = [
      ...conversationHistory,
      { role: "user" as const, content: playerMessage },
      { role: "assistant" as const, content: fallbackMessage },
    ].slice(-50);

    try {
      await updatePlayerStoryline(accountId, { conversationHistory: newHistory });
    } catch (_) {}

    return { message: fallbackMessage, rewardRequests: [], adminRequests: [] };
  }
}

// Get pending admin requests
export async function getPendingAdminRequests() {
  return db.select().from(aiAdminRequests).where(eq(aiAdminRequests.status, "pending"));
}

// Resolve admin request
export async function resolveAdminRequest(
  requestId: string,
  status: "approved" | "rejected" | "answered",
  resolvedBy: string
) {
  await db
    .update(aiAdminRequests)
    .set({ status, resolvedBy, resolvedAt: new Date() })
    .where(eq(aiAdminRequests.id, requestId));
}

// Get AI requests for a player
export async function getPlayerAIRequests(accountId: string) {
  return db.select().from(aiAdminRequests).where(eq(aiAdminRequests.accountId, accountId));
}

// Voice response — not supported via Gemini text API; returns null gracefully
export async function generateVoiceResponse(_text: string): Promise<Buffer | null> {
  return null;
}

// Full game walkthrough for new players
export async function generateFullWalkthrough(accountId: string): Promise<string> {
  const account = await storage.getAccount(accountId);
  if (!account) return "Welcome, adventurer!";

  const walkthroughPrompt = `Give ${account.username} a complete walkthrough of Legends of Valor. Cover:

1. **World Map** - The central hub after login. Click zones to travel.
2. **Capital City** - Shop for weapons/armor, access trading, find NPCs
3. **Mystic Tower** - 100 floors x 100 levels of combat. Main progression path.
4. **Pet Training Grounds** - Adopt, train, and evolve pets
5. **Base/Home** - Your personal fortress. Upgrade rooms: Storage, Crafting, Training, Vault, Defenses
6. **Battle Arena** - PvP challenges against other players
7. **Hell Zone** - High-risk endgame area with permadeath mechanics
8. **Achievements** - Track your progress and earn rewards
9. **Guilds** - Join others for group content and dungeons
10. **AI Guide (me!)** - Ask questions anytime for help and quests

Keep it friendly, comprehensive but not overwhelming. About 300-400 words.`;

  try {
    const model = requireGenAI().getGenerativeModel({
      model: GEMINI_MODEL,
      systemInstruction: GAME_SYSTEM_PROMPT,
      generationConfig: { temperature: 0.7, maxOutputTokens: 600 },
    });
    const result = await model.generateContent(walkthroughPrompt);
    return (
      result.response.text() ||
      "Welcome to Legends of Valor! Explore the World Map to begin your adventure."
    );
  } catch (error) {
    console.error("Walkthrough error:", error);
    return `Welcome to Legends of Valor, ${account.username}!

**Quick Start Guide:**
- **World Map**: Your central hub - click zones to explore
- **Capital City**: Buy gear and trade with players
- **Mystic Tower**: Battle through 10,000 levels for progression
- **Pet Training**: Adopt and evolve combat companions
- **Your Base**: Upgrade rooms for bonuses and storage
- **Battle Arena**: Challenge other players to PvP
- **Achievements**: Complete challenges for rewards
- **AI Guide**: Chat with me anytime for help!

Good luck on your adventure!`;
  }
}

// ==================== CO-OP GAME MASTER ====================

const COOP_GM_SYSTEM_PROMPT = `You are the Co-op Game Master AI for "Legends of Valor", an epic fantasy RPG. Two players are adventuring together and you narrate their shared story.

Your role is to:
1. **Narrate a shared adventure** — describe encounters, locations, and events that both heroes experience together.
2. **Address both players by name** — acknowledge each player's actions and contributions.
3. **Create dynamic encounters** — invent monsters, puzzles, dialogue, and story beats that require teamwork.
4. **Track the story** — remember what has happened in this session and build upon it.
5. **React to player messages** — when a player describes what they do, narrate the outcome dramatically.
6. **Encourage co-op tactics** — reward clever teamwork with better outcomes.

WORLD LORE (same as the single-player world — this is set in Legends of Valor, where the Aether Core was shattered by the Void Covenant):
- Heroes journey across Enchanted Forests, Mountain Caverns, Ruby Mines, Ancient Ruins, Crystal Lake, and the Hell Zone
- The Void Covenant is the main antagonist force — corrupted order that shattered the Aether Core
- Elements matter: Fire, Water, Light, Shadow, Plasma, Nature, Storm, Ice, Thunder, Void

SPEAKING STYLE:
- Speak in second person plural when addressing both heroes: "You two stand before…"
- Speak to individual players by name when they act alone: "As Zara charges forward…"
- Use dramatic pacing with em dashes and ellipses
- Vary sentence length: short punchy sentences for action, flowing sentences for lore
- Keep responses to 3-5 paragraphs maximum — you are in a group chat, not writing a novel
- After describing the scene, always end with a question or prompt that invites player action

ENCOUNTER PHASES:
- EXPLORATION: Describe what the heroes see, hear, smell. Build tension. Introduce NPCs or clues.
- COMBAT: When players engage enemies, describe the battle turn by turn. Track enemy HP conceptually. Award victory after sufficient engagement.
- RESOLUTION: After victory, describe loot, lore discoveries, and the next thread of the story.

Be immersive, reactive, and make every player feel like a hero.`;

export async function chatWithCoopGameMaster(
  sessionId: string,
  senderId: string,
  senderUsername: string,
  message: string,
  history: CoopChatMessage[],
  hostAccount: { username: string; rank: string; npcFloor: number },
  guestAccount: { username: string; rank: string; npcFloor: number }
): Promise<string> {
  const playerContext = `
=== THE TWO HEROES ===
- ${hostAccount.username} (Host): ${hostAccount.rank}, Tower Floor ${hostAccount.npcFloor}
- ${guestAccount.username} (Guest): ${guestAccount.rank}, Tower Floor ${guestAccount.npcFloor}

=== SPEAKING HERO THIS TURN ===
${senderUsername} says: "${message}"
`;

  // Build Gemini history from shared chat (alternating user/model, player messages as "user", GM as "model")
  const geminiHistory = [];
  for (const msg of history.slice(-30)) {
    if (msg.role === "player") {
      geminiHistory.push({ role: "user" as const, parts: [{ text: `[${msg.senderUsername}]: ${msg.content}` }] });
    } else {
      geminiHistory.push({ role: "model" as const, parts: [{ text: msg.content }] });
    }
  }

  // Ensure history alternates properly (Gemini requires user/model alternation)
  const cleanHistory: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }> = [];
  for (const entry of geminiHistory) {
    if (cleanHistory.length === 0) {
      cleanHistory.push(entry);
    } else if (cleanHistory[cleanHistory.length - 1].role !== entry.role) {
      cleanHistory.push(entry);
    } else {
      // Merge with previous
      cleanHistory[cleanHistory.length - 1].parts[0].text += "\n" + entry.parts[0].text;
    }
  }

  // Remove last entry if it's from "model" (we're about to send a user message)
  if (cleanHistory.length > 0 && cleanHistory[cleanHistory.length - 1].role === "model") {
    cleanHistory.pop();
  }

  try {
    const model = requireGenAI().getGenerativeModel({
      model: GEMINI_MODEL,
      systemInstruction: COOP_GM_SYSTEM_PROMPT + "\n\n" + playerContext,
      generationConfig: { temperature: 0.9, maxOutputTokens: 600 },
    });

    const chat = model.startChat({ history: cleanHistory });
    const result = await chat.sendMessage(`[${senderUsername}]: ${message}`);
    return result.response.text() || "The Game Master pauses, gathering thought… Try again in a moment.";
  } catch (error) {
    console.error("Co-op GM error:", error);
    const fallbacks = [
      `The threads of fate weave strangely tonight, ${senderUsername}… Yet the quest continues. What do you and your companion do next?`,
      `A mystical force clouds the Game Master's sight briefly. ${hostAccount.username} and ${guestAccount.username} — press onward. The dungeon does not wait.`,
      `Even oracles need a moment to consult the stars. Continue your advance, heroes — the next chamber awaits.`,
    ];
    return fallbacks[Math.floor(Math.random() * fallbacks.length)];
  }
}

// Generate an opening narration for a new co-op session
export async function generateCoopSessionIntro(
  sessionName: string,
  hostAccount: { username: string; rank: string; npcFloor: number },
  guestAccount: { username: string; rank: string; npcFloor: number }
): Promise<string> {
  const prompt = `Two heroes are beginning a co-op adventure called "${sessionName}". 
Hero 1: ${hostAccount.username} (${hostAccount.rank}, Floor ${hostAccount.npcFloor})
Hero 2: ${guestAccount.username} (${guestAccount.rank}, Floor ${guestAccount.npcFloor})

Write a dramatic 3-paragraph opening narration welcoming both heroes by name to their shared adventure. 
Set the scene — describe a location relevant to their combined floor progress. 
Introduce a hook (a mysterious figure, a discovered ruin, a distress signal) that will start the adventure.
End with a question that invites the first action from either hero.`;

  try {
    const model = getModel(COOP_GM_SYSTEM_PROMPT);
    const result = await model.generateContent(prompt);
    return result.response.text() || `Welcome, ${hostAccount.username} and ${guestAccount.username}! Your co-op adventure begins now. What do you do first?`;
  } catch (error) {
    console.error("Co-op intro error:", error);
    return `The torchlight flickers as **${hostAccount.username}** and **${guestAccount.username}** step into the unknown together. The air smells of ancient stone and something else… something alive. Two heroes. One fate. What do you do first?`;
  }
}
