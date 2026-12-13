import { db } from "./db";
import { worldBosses, worldBossDamage, accounts, playerRanks, type WorldBoss, type PlayerRank } from "@shared/schema";
import { eq, and, desc, sql } from "drizzle-orm";
import { spawnMonster } from "./monster-spawn";

export async function getActiveWorldBoss(): Promise<WorldBoss | null> {
  const [boss] = await db.select()
    .from(worldBosses)
    .where(eq(worldBosses.status, "active"))
    .limit(1);
  
  if (boss && new Date() > boss.expiresAt) {
    await db.update(worldBosses)
      .set({ status: "expired" })
      .where(eq(worldBosses.id, boss.id));
    return null;
  }
  
  return boss || null;
}

const WORLD_BOSS_TEMPLATES = [
  {
    name: "The Aether Devourer",
    elements: ["Void", "Aether"],
    location: "Astral Plane",
    description: "An ancient entity that consumes magic itself, born from the collapse of the first Aether Core.",
  },
  {
    name: "Xar'veth the Void Sovereign",
    elements: ["Void", "Dark"],
    location: "The Shattered Rift",
    description: "The warlord who led the Void Covenant in its original attack on the Aether Core.",
  },
  {
    name: "Infernus Eternus",
    elements: ["Fire", "Plasma"],
    location: "The Molten Abyss",
    description: "A primordial fire titan, reawakened when the Aether Core shattered and bathed the world in chaos.",
  },
  {
    name: "The Undying Leviathan",
    elements: ["Water", "Soul"],
    location: "The Abyssal Depths",
    description: "A sea monster of impossible size whose body is woven from the death-screams of drowned civilizations.",
  },
  {
    name: "Kronath the Shardbreaker",
    elements: ["Earth", "Crystal"],
    location: "The Fractured Core",
    description: "A colossus forged from shattered Valor Shards, its body a living weapon against all living things.",
  },
  {
    name: "Eclipse the Fallen Celestial",
    elements: ["Light", "Dark"],
    location: "The Eclipsed Heavens",
    description: "Once a guardian of the heavens, Eclipse was corrupted by Void energy and now hunts gods and mortals alike.",
  },
];

/** The boss absorbs this many full-roster hits before it can fall. */
export const WORLD_BOSS_ROSTER_HITS = 2;

export async function spawnWorldBoss(manual: boolean = false, rosterDamagePerHit: number = 0): Promise<WorldBoss> {
  const activePlayers = await db.select({ count: sql<number>`count(*)::int` })
    .from(accounts)
    .where(eq(accounts.role, "player"));
  
  const playerCount = activePlayers[0]?.count || 1;
  const bossRank: PlayerRank = "Mythic";
  
  // Size the HP from what the whole roster (players + NPCs) can actually hit
  // for, so one strong player cannot melt it and every account needs multiple
  // hits to bring it down. Falls back to the flat per-player pool when a
  // caller cannot supply a roster estimate.
  const totalHp = rosterDamagePerHit > 0
    ? Math.max(1_000, Math.round(rosterDamagePerHit * WORLD_BOSS_ROSTER_HITS))
    : 1_000_000_000 * Math.max(playerCount, 1);

  // Catastrophically overpowered stats to create a true server-wide challenge
  const bossStats = {
    Str: 50_000_000,
    Def: 40_000_000,
    Spd: 25_000_000,
    Int: 45_000_000,
    Luck: 10_000_000,
    Pot: 999_999_999,
  };

  const template = WORLD_BOSS_TEMPLATES[Math.floor(Math.random() * WORLD_BOSS_TEMPLATES.length)];

  const [newBoss] = await db.insert(worldBosses).values({
    name: template.name,
    type: "World Boss",
    rank: bossRank,
    hp: totalHp,
    maxHp: totalHp,
    stats: bossStats,
    elements: template.elements,
    status: "active",
    spawnedAt: new Date(),
    expiresAt: new Date(Date.now() + 4 * 60 * 60 * 1000), // 4 hours
    location: template.location,
  }).returning();

  return newBoss;
}

export const MAX_ATTACKS_PER_BOSS = 3;

export async function getPlayerBossAttackCount(bossId: string, accountId: string): Promise<number> {
  const [existing] = await db.select()
    .from(worldBossDamage)
    .where(and(
      eq(worldBossDamage.bossId, bossId),
      eq(worldBossDamage.accountId, accountId)
    ));
  return existing?.attackCount ?? 0;
}

export async function recordBossDamage(bossId: string, accountId: string, damage: number): Promise<number> {
  const [existing] = await db.select()
    .from(worldBossDamage)
    .where(and(
      eq(worldBossDamage.bossId, bossId),
      eq(worldBossDamage.accountId, accountId)
    ));

  let newAttackCount: number;
  if (existing) {
    newAttackCount = (existing.attackCount ?? 0) + 1;
    await db.update(worldBossDamage)
      .set({ 
        damage: existing.damage + damage,
        attackCount: newAttackCount,
        lastHitAt: new Date()
      })
      .where(eq(worldBossDamage.id, existing.id));
  } else {
    newAttackCount = 1;
    await db.insert(worldBossDamage).values({
      bossId,
      accountId,
      damage,
      attackCount: 1,
    });
  }

  // Update boss HP
  const [boss] = await db.select().from(worldBosses).where(eq(worldBosses.id, bossId));
  if (boss) {
    const newHp = Math.max(0, boss.hp - damage);
    if (newHp === 0 && boss.status === "active") {
      await db.update(worldBosses)
        .set({ 
          hp: 0, 
          status: "defeated",
          defeatedAt: new Date()
        })
        .where(eq(worldBosses.id, bossId));
      
      // Distribute rewards
      await distributeBossRewards(bossId);
    } else if (boss.status === "active") {
      await db.update(worldBosses)
        .set({ hp: newHp })
        .where(eq(worldBosses.id, bossId));
    }
  }

  return newAttackCount;
}

async function distributeBossRewards(bossId: string) {
  const contributors = await db.select()
    .from(worldBossDamage)
    .where(eq(worldBossDamage.bossId, bossId))
    .orderBy(desc(worldBossDamage.damage));

  for (let i = 0; i < contributors.length; i++) {
    const contributor = contributors[i];
    const rank = i + 1;
    
    // Reward logic: Mythic items distributed by damage rank
    // Rare resources, "World Slayer" title
    let goldReward = 50000;
    let rubyReward = 10;
    let title = null;
    
    if (rank === 1) {
       goldReward = 500000;
       rubyReward = 100;
       title = "World Slayer";
    } else if (rank <= 3) {
       goldReward = 250000;
       rubyReward = 50;
    } else if (rank <= 10) {
       goldReward = 100000;
       rubyReward = 20;
    }

    const [account] = await db.select().from(accounts).where(eq(accounts.id, contributor.accountId));
    if (account) {
      const updates: any = {
        gold: sql`${accounts.gold} + ${goldReward}`,
        rubies: sql`${accounts.rubies} + ${rubyReward}`
      };
      
      if (title) {
        const currentTitles = (account as any).unlockedTitles || [];
        if (!currentTitles.includes(title)) {
          updates.unlockedTitles = [...currentTitles, title];
        }
      }
      
      // Add Mythic item for top rank
      if (rank === 1) {
        // Just as an example, we could add a specific mythic item to inventory
        // But for now we just give a lot of gold/rubies as per existing logic, 
        // and a title.
      }

      await db.update(accounts)
        .set(updates)
        .where(eq(accounts.id, contributor.accountId));
    }
  }
}
