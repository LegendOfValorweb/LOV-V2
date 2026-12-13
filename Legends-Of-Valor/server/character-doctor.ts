import { eq, sql } from "drizzle-orm";
import { db } from "./db";
import { accounts, inventoryItems, pets, playerRanks, EXTRA_WEAPON_SLOTS } from "@shared/schema";
import { getItemById, getResourceById } from "../client/src/lib/items-data";
import { gemFromItemId } from "@shared/gems-data";
import { evictAccountCache, evictInventoryCache } from "./storage";

/**
 * Admin "character doctor".
 *
 * diagnoseCharacter() scans one account and every row that references it for
 * broken state (equipped slots pointing at missing inventory rows, pets that no
 * longer exist, unknown item ids, invalid stats/currencies, …) and reports how
 * much data the profile holds.
 *
 * resetCharacter() wipes the character's owned rows and puts the account row
 * back to its column defaults (keeping username/password/role/race/gender/
 * portrait), inside one transaction. It never relies on the client sending the
 * player's rows, so it works no matter how large the profile is.
 */

export type DoctorIssue = {
  id: string;
  severity: "error" | "warning";
  title: string;
  detail: string;
};

export type CharacterReport = {
  account: {
    id: string;
    username: string;
    role: string;
    rank: string;
    race: string | null;
    gender: string | null;
    gold: number;
    rubies: number;
    wins: number;
    losses: number;
    npcFloor: number;
    npcLevel: number;
    lastActive: string | null;
  };
  profile: { totalRows: number; tables: { table: string; rows: number }[] };
  inventory: { items: number; equippedSlots: number; artifactSlots: number; pets: number };
  issues: DoctorIssue[];
  scannedAt: string;
};

const KNOWN_EQUIP_SLOTS = new Set<string>(["weapon", "armor", "accessory1", "accessory2", "shield", ...EXTRA_WEAPON_SLOTS]);

/** Every FK column in the database that points at accounts. */
async function accountReferenceColumns(): Promise<{ table: string; column: string }[]> {
  const result = await db.execute(sql`
    select conrelid::regclass::text as tbl, a.attname as col
    from pg_constraint c
    join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any(c.conkey)
    where c.contype = 'f' and c.confrelid = 'accounts'::regclass
  `);
  const rows = ((result as any).rows ?? []) as { tbl: string; col: string }[];
  return rows.map((r) => ({ table: r.tbl, column: r.col }));
}

/** Row counts for every table that references the account, in one round trip. */
async function profileCounts(accountId: string): Promise<{ totalRows: number; tables: { table: string; rows: number }[] }> {
  const refs = await accountReferenceColumns();
  if (refs.length === 0) return { totalRows: 0, tables: [] };

  const parts = refs.map(
    (r) => sql`select ${r.table}::text as tbl, count(*)::int as rows from ${sql.identifier(r.table)} where ${sql.identifier(r.column)} = ${accountId}`,
  );
  const result = await db.execute(sql.join(parts, sql` union all `));
  const rows = ((result as any).rows ?? []) as { tbl: string; rows: number }[];

  const byTable = new Map<string, number>();
  for (const row of rows) {
    byTable.set(row.tbl, (byTable.get(row.tbl) ?? 0) + Number(row.rows ?? 0));
  }
  const tables = Array.from(byTable.entries())
    .map(([table, rows]) => ({ table, rows }))
    .filter((t) => t.rows > 0)
    .sort((a, b) => b.rows - a.rows || a.table.localeCompare(b.table));
  return { totalRows: tables.reduce((n, t) => n + t.rows, 0), tables };
}

const CURRENCY_FIELDS: { key: keyof typeof accounts.$inferSelect; label: string }[] = [
  { key: "gold", label: "Gold" },
  { key: "rubies", label: "Rubies" },
  { key: "soulShards", label: "Soul Shards" },
  { key: "focusedShards", label: "Focused Shards" },
  { key: "trainingPoints", label: "Training Points" },
  { key: "runes", label: "Runes" },
  { key: "valorTokens", label: "Valor Tokens" },
  { key: "craftingMats", label: "Crafting Materials" },
  { key: "mysticShards", label: "Mystic Shards" },
  { key: "unityCoins", label: "Unity Coins" },
  { key: "vaultGold", label: "Vault Gold" },
];

const STAT_KEYS = ["Str", "Def", "Spd", "Int", "Luck"] as const;

export async function diagnoseCharacter(accountId: string): Promise<CharacterReport | null> {
  const [account] = await db.select().from(accounts).where(eq(accounts.id, accountId));
  if (!account) return null;

  const inventory = await db.select().from(inventoryItems).where(eq(inventoryItems.accountId, accountId));
  const petRows = await db.select().from(pets).where(eq(pets.accountId, accountId));

  const issues: DoctorIssue[] = [];
  const report = (severity: DoctorIssue["severity"], id: string, title: string, detail: string) => {
    issues.push({ id, severity, title, detail });
  };

  // ── Account row ────────────────────────────────────────────────────────────
  if (!(playerRanks as readonly string[]).includes(account.rank)) {
    report("warning", "account.rank", "Unknown rank", `Rank "${account.rank}" is not one of the game's ranks.`);
  }

  const stats = (account.stats ?? {}) as Record<string, unknown>;
  for (const key of STAT_KEYS) {
    const value = stats[key];
    if (typeof value !== "number" || !Number.isFinite(value)) {
      report("error", `account.stats.${key}`, `Broken ${key} stat`, `Base ${key} is ${JSON.stringify(value)} instead of a number.`);
    } else if (value < 0) {
      report("warning", `account.stats.${key}`, `Negative ${key} stat`, `Base ${key} is ${value}.`);
    }
  }

  for (const { key, label } of CURRENCY_FIELDS) {
    const value = account[key] as unknown;
    if (typeof value !== "number" || !Number.isFinite(value)) {
      report("error", `account.${String(key)}`, `Broken ${label} balance`, `${label} is ${JSON.stringify(value)} instead of a number.`);
    } else if (value < 0) {
      report("error", `account.${String(key)}`, `Negative ${label} balance`, `${label} is ${value}.`);
    }
  }

  if (typeof account.energy === "number" && account.energy > account.maxEnergy) {
    report("warning", "account.energy", "Energy above maximum", `Energy is ${account.energy} but the maximum is ${account.maxEnergy}.`);
  }
  if (account.npcFloor < 1) {
    report("warning", "account.npcFloor", "Invalid tower floor", `Tower floor is ${account.npcFloor}.`);
  }
  if (account.highestNpcFloor < account.npcFloor) {
    report("warning", "account.highestNpcFloor", "Highest floor below current floor", `Highest floor ${account.highestNpcFloor} is lower than the current floor ${account.npcFloor}.`);
  }
  if (!Array.isArray(account.pets)) {
    report("error", "account.pets", "Broken pet list", "The profile's pet list is not a list.");
  }
  if (!Array.isArray(account.artifactSlots)) {
    report("error", "account.artifactSlots", "Broken artifact sockets", "The artifact socket list is not a list.");
  }
  if (!Array.isArray(account.geneticTraits)) {
    report("warning", "account.geneticTraits", "Broken trait list", "The genetic trait list is not a list.");
  }
  if (!Array.isArray(account.combatLog)) {
    report("warning", "account.combatLog", "Broken combat log", "The combat log is not a list.");
  }

  // ── Inventory ──────────────────────────────────────────────────────────────
  const byRowId = new Map(inventory.map((item) => [item.id, item]));
  const byItemId = new Map<string, typeof inventory>();
  for (const item of inventory) {
    const list = byItemId.get(item.itemId) ?? [];
    list.push(item);
    byItemId.set(item.itemId, list);
  }

  const equipped = account.equipped;
  let equippedSlots = 0;
  if (!equipped || typeof equipped !== "object" || Array.isArray(equipped)) {
    report("error", "account.equipped", "Broken equipped gear", "The equipped gear block is not an object.");
  } else {
    const usedBy = new Map<string, string[]>();
    for (const [slot, value] of Object.entries(equipped as Record<string, unknown>)) {
      if (!value) continue;
      equippedSlots += 1;
      if (!KNOWN_EQUIP_SLOTS.has(slot)) {
        report("warning", `equipped.${slot}`, `Unknown gear slot "${slot}"`, `Slot "${slot}" is not a real equipment slot.`);
      }
      if (typeof value !== "string") {
        report("error", `equipped.${slot}`, `Broken ${slot} slot`, `The ${slot} slot holds ${JSON.stringify(value)} instead of an item reference.`);
        continue;
      }
      // Slots hold the inventory row id (current) or the item id (legacy rows).
      const row = byRowId.get(value) ?? byItemId.get(value)?.[0];
      if (!row) {
        report(
          "error",
          `equipped.${slot}`,
          `Equipped ${slot} is not in the inventory`,
          `The ${slot} slot points to "${value}", but the player has no matching inventory row (${inventory.length} items). That gear will not show or count until the slot is cleared or the item is restored.`,
        );
        continue;
      }
      const slots = usedBy.get(row.id) ?? [];
      slots.push(slot);
      usedBy.set(row.id, slots);
    }
    for (const [rowId, slots] of Array.from(usedBy.entries())) {
      if (slots.length > 1) {
        const item = byRowId.get(rowId);
        report(
          "error",
          `equipped.duplicate.${rowId}`,
          "Same item equipped in several slots",
          `"${item?.itemId ?? rowId}" is equipped in ${slots.join(", ")}.`,
        );
      }
    }
  }

  const artifactSlots = Array.isArray(account.artifactSlots) ? (account.artifactSlots as string[]) : [];
  for (const id of artifactSlots) {
    if (!byRowId.has(id)) {
      report("error", `artifact.${id}`, "Artifact socket points to a missing item", `Socket holds "${id}", which is not an inventory row of this player.`);
    }
  }
  const equippedValues = new Set(
    equipped && typeof equipped === "object" ? Object.values(equipped as Record<string, unknown>).filter((v): v is string => typeof v === "string") : [],
  );
  for (const id of artifactSlots) {
    if (equippedValues.has(id)) {
      report("warning", `artifact.overlap.${id}`, "Item both equipped and socketed", `"${id}" is worn and socketed in the artifact at the same time.`);
    }
  }

  for (const item of inventory) {
    // Gear, gathered resources and gems all live in inventory_items, so all
    // three catalogues count as known.
    if (!getItemById(item.itemId) && !getResourceById(item.itemId) && !gemFromItemId(item.itemId)) {
      report(
        "error",
        `inventory.${item.id}`,
        "Unknown item in inventory",
        `Row ${item.id} holds item "${item.itemId}", which is not in the item, resource or gem catalog.`,
      );
    }
    if (!Array.isArray(item.gems)) {
      report("warning", `inventory.${item.id}.gems`, "Broken gem list", `Item row ${item.id} has a gem list that is not a list.`);
    } else if (item.gems.some((gem) => !gem || typeof gem.gemId !== "string")) {
      report("warning", `inventory.${item.id}.gems`, "Broken gem entry", `Item row ${item.id} has a socketed gem without an id.`);
    }
    if (item.durability < 0 || item.maxDurability < 0) {
      report("warning", `inventory.${item.id}.durability`, "Negative durability", `Item row ${item.id} has durability ${item.durability}/${item.maxDurability}.`);
    }
    if (item.upgradeLevel < 0 || item.upgradeLevel > 10) {
      report("warning", `inventory.${item.id}.upgrade`, "Reforge level out of range", `Item row ${item.id} is +${item.upgradeLevel}.`);
    }
  }

  // ── Pets ───────────────────────────────────────────────────────────────────
  const petIds = new Set(petRows.map((pet) => pet.id));
  const listedPetIds = Array.isArray(account.pets) ? (account.pets as string[]) : [];
  for (const id of listedPetIds) {
    if (!petIds.has(id)) {
      report("error", `pets.${id}`, "Pet on the profile is missing", `The profile lists pet "${id}", but that pet no longer exists.`);
    }
  }
  // The pets table is the real pet list — the profile's legacy pets array is
  // not what the pet page, battles or the HUD read, so a pet that only exists
  // in the table is healthy, not a bug.
  if (account.equippedPetId && !petIds.has(account.equippedPetId)) {
    report("error", "pets.equipped", "Equipped pet is missing", `The equipped pet "${account.equippedPetId}" no longer exists.`);
  }

  const profile = await profileCounts(accountId);

  return {
    account: {
      id: account.id,
      username: account.username,
      role: account.role,
      rank: account.rank,
      race: account.race ?? null,
      gender: account.gender ?? null,
      gold: account.gold,
      rubies: account.rubies,
      wins: account.wins,
      losses: account.losses,
      npcFloor: account.npcFloor,
      npcLevel: account.npcLevel,
      lastActive: account.lastActive ? new Date(account.lastActive).toISOString() : null,
    },
    profile,
    inventory: { items: inventory.length, equippedSlots, artifactSlots: artifactSlots.length, pets: petRows.length },
    issues,
    scannedAt: new Date().toISOString(),
  };
}

/**
 * Character-owned rows, cleared by a reset. Shared/social structures (guilds,
 * auctions, events, quests, server achievements, hell-zone sessions) are left
 * alone; they belong to the world, not to this character.
 */
const CHARACTER_DATA: { table: string; columns: string[] }[] = [
  { table: "activity_feed", columns: ["account_id"] },
  { table: "ai_admin_requests", columns: ["account_id"] },
  { table: "armies", columns: ["account_id"] },
  { table: "army_raids", columns: ["attacker_id", "defender_id"] },
  { table: "army_training_queue", columns: ["account_id"] },
  { table: "auction_bids", columns: ["bidder_id"] },
  { table: "birds", columns: ["account_id"] },
  { table: "bounties", columns: ["placed_by", "target_id"] },
  { table: "casino_history", columns: ["account_id"] },
  { table: "challenges", columns: ["challenger_id", "challenged_id"] },
  { table: "coop_sessions", columns: ["host_id", "guest_id"] },
  { table: "dimension_portals", columns: ["account_id"] },
  { table: "dimension_runs", columns: ["account_id"] },
  { table: "event_progress", columns: ["account_id"] },
  { table: "event_registrations", columns: ["account_id"] },
  { table: "fish", columns: ["account_id"] },
  { table: "guild_quest_contributions", columns: ["account_id"] },
  { table: "guild_vault_logs", columns: ["account_id"] },
  { table: "hell_zone_participants", columns: ["account_id"] },
  { table: "inventory_items", columns: ["account_id"] },
  { table: "leaderboard_entries", columns: ["account_id"] },
  { table: "monster_spawn_log", columns: ["account_id"] },
  { table: "pet_battles", columns: ["challenger_id", "challenged_id"] },
  { table: "pets", columns: ["account_id"] },
  { table: "player_achievements", columns: ["account_id"] },
  { table: "player_badges", columns: ["account_id"] },
  { table: "player_claims", columns: ["account_id"] },
  { table: "player_inbox", columns: ["account_id"] },
  { table: "player_modifiers", columns: ["account_id"] },
  { table: "player_quests", columns: ["account_id"] },
  { table: "player_skills", columns: ["account_id"] },
  { table: "player_snapshots", columns: ["account_id"] },
  { table: "player_storylines", columns: ["account_id"] },
  { table: "player_titles", columns: ["account_id"] },
  { table: "prestige_history", columns: ["account_id"] },
  { table: "quest_assignments", columns: ["account_id"] },
  { table: "quest_reward_requests", columns: ["account_id"] },
  { table: "skill_bids", columns: ["bidder_id"] },
  { table: "skill_tree_nodes", columns: ["account_id"] },
  { table: "soul_links", columns: ["player1_id", "player2_id"] },
  { table: "tournament_betting", columns: ["account_id"] },
  { table: "valorpedia_discoveries", columns: ["account_id"] },
  { table: "valorpedia_milestones_claimed", columns: ["account_id"] },
  { table: "world_boss_damage", columns: ["account_id"] },
  { table: "zone_dungeon_runs", columns: ["account_id"] },
  { table: "zone_npc_progress", columns: ["account_id"] },
];

/** Identity columns kept when the rest of the account row is reset to defaults. */
const PRESERVE_COLUMNS = new Set(["id", "username", "password", "role", "race", "gender", "portrait", "vip_until"]);

export type ResetResult =
  | { ok: true; username: string; cleared: { table: string; rows: number }[]; totalRowsCleared: number }
  | { ok: false; reason: "not_found" | "protected" };

export async function resetCharacter(accountId: string): Promise<ResetResult> {
  const [account] = await db.select().from(accounts).where(eq(accounts.id, accountId));
  if (!account) return { ok: false, reason: "not_found" };
  if (account.role !== "player") return { ok: false, reason: "protected" };

  const cleared: { table: string; rows: number }[] = [];

  await db.transaction(async (tx) => {
    // Trades first: trade_items rows of other players point at trades this
    // player started, so the whole trade (with its items) goes, then leftovers.
    const tradeItems = await tx.execute(sql`
      delete from trade_items
      where trade_id in (select id from trades where initiator_id = ${accountId} or recipient_id = ${accountId})
    `);
    const trades = await tx.execute(sql`delete from trades where initiator_id = ${accountId} or recipient_id = ${accountId}`);
    const looseTradeItems = await tx.execute(sql`delete from trade_items where owner_id = ${accountId}`);
    const tradeRows = ((tradeItems as any).rowCount ?? 0) + ((trades as any).rowCount ?? 0) + ((looseTradeItems as any).rowCount ?? 0);
    if (tradeRows > 0) cleared.push({ table: "trades", rows: tradeRows });

    // Physical shards are referenced by shard events, so those go first.
    const shardEvents = await tx.execute(sql`
      delete from shard_events
      where triggered_by = ${accountId} or shard_id in (select id from shards where owner_id = ${accountId})
    `);
    const shards = await tx.execute(sql`delete from shards where owner_id = ${accountId}`);
    const shardRows = ((shardEvents as any).rowCount ?? 0) + ((shards as any).rowCount ?? 0);
    if (shardRows > 0) cleared.push({ table: "shards", rows: shardRows });

    for (const { table, columns } of CHARACTER_DATA) {
      let rows = 0;
      for (const column of columns) {
        const result = await tx.execute(sql`delete from ${sql.identifier(table)} where ${sql.identifier(column)} = ${accountId}`);
        rows += (result as any).rowCount ?? 0;
      }
      if (rows > 0) cleared.push({ table, rows });
    }

    // Put every other account column back to its schema default (or NULL when
    // the column is nullable and has no default), keeping the identity columns.
    const columnResult = await tx.execute(sql`
      select column_name, is_nullable, column_default is not null as has_default
      from information_schema.columns
      where table_schema = current_schema() and table_name = 'accounts'
    `);
    const columnRows = ((columnResult as any).rows ?? []) as { column_name: string; is_nullable: string; has_default: boolean }[];
    const assignments = columnRows
      .filter((c) => !PRESERVE_COLUMNS.has(c.column_name))
      .map((c) => {
        if (c.has_default) return sql`${sql.identifier(c.column_name)} = default`;
        if (c.is_nullable === "YES") return sql`${sql.identifier(c.column_name)} = null`;
        return null;
      })
      .filter((value): value is NonNullable<typeof value> => value !== null);

    if (assignments.length > 0) {
      await tx.execute(sql`update accounts set ${sql.join(assignments, sql`, `)} where id = ${accountId}`);
    }
  });

  evictAccountCache(accountId);
  evictInventoryCache(accountId);

  return {
    ok: true,
    username: account.username,
    cleared,
    totalRowsCleared: cleared.reduce((sum, entry) => sum + entry.rows, 0),
  };
}
