// Seasonal systems: the world-map theme (admin controlled) and the playable
// Winter Festival (Christmas) event. Routes are registered from routes.ts,
// inside registerRoutes(), so the /api/admin guard already applies.

import type { Express } from "express";
import { and, desc, eq } from "drizzle-orm";
import { db } from "./db";
import { storage, evictAccountCache } from "./storage";
import { accounts, eventProgress, gameSettings } from "@shared/schema";
import { DEFAULT_MAP_THEME, MAP_THEMES, isMapThemeId, type MapThemeId } from "@shared/map-themes";
import {
  CHRISTMAS_EVENT_ID,
  CHRISTMAS_EVENT_NAME,
  CHRISTMAS_MILESTONES,
  GIFT_COOLDOWN_MS,
  KRAMPUS_SLAYER_REWARDS,
  KRAMPUS_SLAYER_SNOWFLAKES,
  SNOWBALL_COOLDOWN_MS,
  SNOWFLAKE_COOLDOWN_MS,
  krampusMaxHp,
  rollChristmasGift,
} from "@shared/christmas-event";

const THEME_KEY = "mapTheme";
const CHRISTMAS_KEY = "christmasEvent";

type ChristmasState = {
  active: boolean;
  startsAt: string;
  endsAt: string;
  bossLevel: number;
  bossHp: number;
  bossMaxHp: number;
};

// The event is playable out of the box. An admin can end it from the admin
// panel; once a state exists it is never re-seeded.
function defaultChristmasState(): ChristmasState {
  const now = new Date();
  const year = now.getUTCMonth() === 11 && now.getUTCDate() > 6 ? now.getUTCFullYear() + 1 : now.getUTCFullYear();
  let endsAt = new Date(Date.UTC(year, 0, 6, 23, 59, 59));
  if (endsAt.getTime() < now.getTime()) {
    endsAt = new Date(Date.UTC(now.getUTCFullYear() + 1, 0, 6, 23, 59, 59));
  }
  return {
    active: true,
    startsAt: now.toISOString(),
    endsAt: endsAt.toISOString(),
    bossLevel: 1,
    bossHp: krampusMaxHp(1),
    bossMaxHp: krampusMaxHp(1),
  };
}

async function readSetting<T>(key: string): Promise<T | null> {
  const [row] = await db.select().from(gameSettings).where(eq(gameSettings.key, key));
  return (row?.value as T) ?? null;
}

async function writeSetting(key: string, value: Record<string, any>): Promise<void> {
  await db
    .insert(gameSettings)
    .values({ key, value })
    .onConflictDoUpdate({ target: gameSettings.key, set: { value, updatedAt: new Date() } });
}

async function getMapTheme(): Promise<MapThemeId> {
  const stored = await readSetting<{ theme?: string }>(THEME_KEY);
  if (stored && isMapThemeId(stored.theme)) return stored.theme;
  // No admin choice yet: December belongs to the Winter Festival.
  const christmas = await getChristmasState();
  return christmas.active ? "christmas" : DEFAULT_MAP_THEME;
}

async function getChristmasState(): Promise<ChristmasState> {
  const stored = await readSetting<ChristmasState>(CHRISTMAS_KEY);
  if (!stored) return defaultChristmasState();
  return { ...defaultChristmasState(), ...stored };
}

async function getOrCreateProgress(accountId: string) {
  const [existing] = await db
    .select()
    .from(eventProgress)
    .where(and(eq(eventProgress.accountId, accountId), eq(eventProgress.eventId, CHRISTMAS_EVENT_ID)));
  if (existing) return existing;
  const [created] = await db
    .insert(eventProgress)
    .values({ accountId, eventId: CHRISTMAS_EVENT_ID })
    .onConflictDoNothing()
    .returning();
  if (created) return created;
  // Another request created it between the select and the insert.
  const [row] = await db
    .select()
    .from(eventProgress)
    .where(and(eq(eventProgress.accountId, accountId), eq(eventProgress.eventId, CHRISTMAS_EVENT_ID)));
  if (!row) throw new Error("Failed to create event progress");
  return row;
}

function secondsLeft(lastAt: Date | string | null, cooldownMs: number): number {
  if (!lastAt) return 0;
  const elapsed = Date.now() - new Date(lastAt).getTime();
  return Math.max(0, Math.ceil((cooldownMs - elapsed) / 1000));
}

export function registerSeasonalRoutes(
  app: Express,
  broadcastToAllPlayers: (event: string, data: any) => void,
) {
  // ── Map theme ─────────────────────────────────────────────────────────────
  app.get("/api/game-theme", async (_req, res) => {
    try {
      res.json({ theme: await getMapTheme(), themes: MAP_THEMES });
    } catch {
      res.status(500).json({ error: "Failed to fetch map theme" });
    }
  });

  app.post("/api/admin/game-theme", async (req, res) => {
    try {
      const { theme } = req.body || {};
      if (!isMapThemeId(theme)) {
        return res.status(400).json({ error: "Unknown theme" });
      }
      await writeSetting(THEME_KEY, { theme });
      broadcastToAllPlayers("mapTheme", { theme });
      res.json({ success: true, theme });
    } catch {
      res.status(500).json({ error: "Failed to set map theme" });
    }
  });

  // ── Winter Festival ───────────────────────────────────────────────────────
  app.get("/api/christmas/status", async (req, res) => {
    try {
      const accountId = req.query.accountId as string;
      const state = await getChristmasState();

      let player: any = null;
      if (accountId && (await storage.getAccount(accountId))) {
        const progress = await getOrCreateProgress(accountId);
        player = {
          score: progress.score,
          giftsOpened: progress.giftsOpened,
          bossDamage: progress.bossDamage,
          claimedTiers: progress.claimedTiers,
          cooldowns: {
            collect: secondsLeft(progress.lastCollectAt, SNOWFLAKE_COOLDOWN_MS),
            throw: secondsLeft(progress.lastThrowAt, SNOWBALL_COOLDOWN_MS),
            gift: secondsLeft(progress.lastGiftAt, GIFT_COOLDOWN_MS),
          },
        };
      }

      const leaderboard = await db
        .select({
          username: accounts.username,
          score: eventProgress.score,
          bossDamage: eventProgress.bossDamage,
        })
        .from(eventProgress)
        .innerJoin(accounts, eq(eventProgress.accountId, accounts.id))
        .where(eq(eventProgress.eventId, CHRISTMAS_EVENT_ID))
        .orderBy(desc(eventProgress.score))
        .limit(10);

      res.json({
        eventId: CHRISTMAS_EVENT_ID,
        name: CHRISTMAS_EVENT_NAME,
        active: state.active,
        startsAt: state.startsAt,
        endsAt: state.endsAt,
        boss: { name: "Krampus", level: state.bossLevel, hp: state.bossHp, maxHp: state.bossMaxHp },
        milestones: CHRISTMAS_MILESTONES.map((m) => ({
          ...m,
          claimed: !!player?.claimedTiers?.includes(m.id),
        })),
        player,
        leaderboard,
      });
    } catch (e) {
      console.error("[Christmas] status error:", e);
      res.status(500).json({ error: "Failed to fetch event status" });
    }
  });

  app.post("/api/christmas/collect", async (req, res) => {
    try {
      const { accountId } = req.body || {};
      const account = accountId ? await storage.getAccount(accountId) : null;
      if (!account) return res.status(404).json({ error: "Account not found" });

      const state = await getChristmasState();
      if (!state.active) return res.status(400).json({ error: "The Winter Festival is not active" });

      const progress = await getOrCreateProgress(accountId);
      const wait = secondsLeft(progress.lastCollectAt, SNOWFLAKE_COOLDOWN_MS);
      if (wait > 0) return res.status(429).json({ error: "Too fast", cooldown: wait });

      const golden = Math.random() < 0.12;
      const caught = 1 + Math.floor(Math.random() * 3);
      const snowflakes = caught + (golden ? 10 : 0);
      const bonusGold = !golden && Math.random() < 0.1 ? 500 : 0;

      await db
        .update(eventProgress)
        .set({
          score: progress.score + snowflakes,
          lastCollectAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(eventProgress.id, progress.id));

      if (bonusGold > 0) {
        await storage.applyQuestRewards(accountId, { gold: bonusGold });
        evictAccountCache(accountId);
      }

      res.json({
        snowflakes,
        golden,
        bonusGold,
        total: progress.score + snowflakes,
        cooldown: Math.ceil(SNOWFLAKE_COOLDOWN_MS / 1000),
      });
    } catch (e) {
      console.error("[Christmas] collect error:", e);
      res.status(500).json({ error: "Failed to catch snowflake" });
    }
  });

  app.post("/api/christmas/throw", async (req, res) => {
    try {
      const { accountId } = req.body || {};
      const account = accountId ? await storage.getAccount(accountId) : null;
      if (!account) return res.status(404).json({ error: "Account not found" });

      const state = await getChristmasState();
      if (!state.active) return res.status(400).json({ error: "The Winter Festival is not active" });

      const progress = await getOrCreateProgress(accountId);
      const wait = secondsLeft(progress.lastThrowAt, SNOWBALL_COOLDOWN_MS);
      if (wait > 0) return res.status(429).json({ error: "Too fast", cooldown: wait });

      const luck = (account.stats as any)?.Luck || 10;
      const crit = Math.random() < 0.15;
      const base = 8_000 + Math.floor(Math.random() * 7_000) + luck * 20;
      const damage = crit ? base * 2 : base;

      let bossHp = Math.max(0, state.bossHp - damage);
      let bossKilled = false;
      let rewards: Record<string, number> = {};
      let snowflakes = 1;

      if (bossHp <= 0) {
        bossKilled = true;
        const nextLevel = state.bossLevel + 1;
        bossHp = krampusMaxHp(nextLevel);
        rewards = { ...KRAMPUS_SLAYER_REWARDS };
        snowflakes += KRAMPUS_SLAYER_SNOWFLAKES;
        await storage.applyQuestRewards(accountId, KRAMPUS_SLAYER_REWARDS);
        evictAccountCache(accountId);
        await writeSetting(CHRISTMAS_KEY, {
          ...state,
          bossLevel: nextLevel,
          bossHp,
          bossMaxHp: krampusMaxHp(nextLevel),
        });
        broadcastToAllPlayers("christmasBossDown", { level: state.bossLevel, by: account.username });
      } else {
        await writeSetting(CHRISTMAS_KEY, { ...state, bossHp });
      }

      await db
        .update(eventProgress)
        .set({
          score: progress.score + snowflakes,
          bossDamage: progress.bossDamage + damage,
          lastThrowAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(eventProgress.id, progress.id));

      res.json({
        damage,
        crit,
        bossKilled,
        rewards,
        snowflakes,
        boss: {
          name: "Krampus",
          level: bossKilled ? state.bossLevel + 1 : state.bossLevel,
          hp: bossHp,
          maxHp: bossKilled ? krampusMaxHp(state.bossLevel + 1) : state.bossMaxHp,
        },
        cooldown: Math.ceil(SNOWBALL_COOLDOWN_MS / 1000),
      });
    } catch (e) {
      console.error("[Christmas] throw error:", e);
      res.status(500).json({ error: "Failed to throw snowball" });
    }
  });

  app.post("/api/christmas/gift", async (req, res) => {
    try {
      const { accountId } = req.body || {};
      const account = accountId ? await storage.getAccount(accountId) : null;
      if (!account) return res.status(404).json({ error: "Account not found" });

      const state = await getChristmasState();
      if (!state.active) return res.status(400).json({ error: "The Winter Festival is not active" });

      const progress = await getOrCreateProgress(accountId);
      const wait = secondsLeft(progress.lastGiftAt, GIFT_COOLDOWN_MS);
      if (wait > 0) return res.status(429).json({ error: "Too fast", cooldown: wait });

      const gift = rollChristmasGift();
      if (Object.keys(gift.rewards).length > 0) {
        await storage.applyQuestRewards(accountId, gift.rewards);
        evictAccountCache(accountId);
      }

      await db
        .update(eventProgress)
        .set({
          score: progress.score + (gift.snowflakes || 0),
          giftsOpened: progress.giftsOpened + 1,
          lastGiftAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(eventProgress.id, progress.id));

      res.json({
        gift: { id: gift.id, label: gift.label, rewards: gift.rewards, snowflakes: gift.snowflakes || 0 },
        total: progress.score + (gift.snowflakes || 0),
        cooldown: Math.ceil(GIFT_COOLDOWN_MS / 1000),
      });
    } catch (e) {
      console.error("[Christmas] gift error:", e);
      res.status(500).json({ error: "Failed to open gift" });
    }
  });

  app.post("/api/christmas/claim", async (req, res) => {
    try {
      const { accountId, tierId } = req.body || {};
      const account = accountId ? await storage.getAccount(accountId) : null;
      if (!account) return res.status(404).json({ error: "Account not found" });

      const milestone = CHRISTMAS_MILESTONES.find((m) => m.id === Number(tierId));
      if (!milestone) return res.status(404).json({ error: "Unknown milestone" });

      const progress = await getOrCreateProgress(accountId);
      if (progress.score < milestone.snowflakes) {
        return res.status(400).json({ error: "Not enough snowflakes yet" });
      }
      if (progress.claimedTiers.includes(milestone.id)) {
        return res.status(400).json({ error: "Milestone already claimed" });
      }

      await storage.applyQuestRewards(accountId, milestone.rewards);
      evictAccountCache(accountId);

      const claimedTiers = [...progress.claimedTiers, milestone.id];
      await db
        .update(eventProgress)
        .set({ claimedTiers, updatedAt: new Date() })
        .where(eq(eventProgress.id, progress.id));

      res.json({ success: true, rewards: milestone.rewards, claimedTiers });
    } catch (e) {
      console.error("[Christmas] claim error:", e);
      res.status(500).json({ error: "Failed to claim reward" });
    }
  });

  // ── Admin: start / end the Winter Festival ────────────────────────────────
  app.post("/api/admin/christmas/start", async (_req, res) => {
    try {
      const now = new Date();
      const endsAt = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
      await writeSetting(CHRISTMAS_KEY, {
        active: true,
        startsAt: now.toISOString(),
        endsAt: endsAt.toISOString(),
        bossLevel: 1,
        bossHp: krampusMaxHp(1),
        bossMaxHp: krampusMaxHp(1),
      });
      // Turning the festival on switches the world to the winter theme, as the
      // admin card promises, so the change is visible immediately.
      await writeSetting(THEME_KEY, { theme: "christmas" });
      broadcastToAllPlayers("mapTheme", { theme: "christmas" });
      broadcastToAllPlayers("christmasStarted", { endsAt: endsAt.toISOString() });
      res.json({ success: true, endsAt: endsAt.toISOString() });
    } catch {
      res.status(500).json({ error: "Failed to start the Winter Festival" });
    }
  });

  app.post("/api/admin/christmas/end", async (_req, res) => {
    try {
      const state = await getChristmasState();
      await writeSetting(CHRISTMAS_KEY, { ...state, active: false });
      // Restore the classic map only if the festival's winter theme is still up.
      const storedTheme = await readSetting<{ theme?: string }>(THEME_KEY);
      if (storedTheme?.theme === "christmas") {
        await writeSetting(THEME_KEY, { theme: DEFAULT_MAP_THEME });
        broadcastToAllPlayers("mapTheme", { theme: DEFAULT_MAP_THEME });
      }
      res.json({ success: true });
    } catch {
      res.status(500).json({ error: "Failed to end the Winter Festival" });
    }
  });
}
