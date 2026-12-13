// Creates the schema in a brand-new database on first boot.
//
// The tables are defined in shared/schema.ts and compiled to plain SQL in
// migrations/ (regenerate with `npm run db:generate` after schema edits).
// A freshly provisioned database starts with no tables at all: the server
// boots and serves the page, but every query fails with
// `relation "accounts" does not exist` and login breaks.
//
// This used to shell out to `drizzle-kit push`, which is interactive: when it
// saw a table of the same name in another schema it stopped on an
// "is this table created or renamed?" prompt, got no answer, and exited
// without creating anything — leaving production with no tables while the
// startup log claimed the schema was created. Applying the SQL directly is
// deterministic and needs no prompts, no drizzle-kit and no dev dependencies.
//
// It only runs while `public.accounts` is missing, so later deploys never
// re-apply DDL to a database that already holds player data.
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) {
  console.log("[db] DATABASE_URL is not set — skipping schema check");
  process.exit(0);
}

// Same SSL rules as server/db.ts.
const host = (() => {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
})();
const useSsl =
  process.env.DATABASE_SSL === "true" ||
  (process.env.DATABASE_SSL !== "false" &&
    process.env.NODE_ENV === "production" &&
    !["localhost", "127.0.0.1", "db"].includes(host) &&
    !host.endsWith(".internal"));

const client = new pg.Client({
  connectionString: url,
  ssl: useSsl ? { rejectUnauthorized: false } : false,
  connectionTimeoutMillis: 10_000,
});

let schemaPresent = false;
try {
  await client.connect();
  const { rows } = await client.query(
    "select to_regclass('public.accounts') as table_name",
  );
  schemaPresent = Boolean(rows[0].table_name);
} catch (error) {
  // A database we cannot reach yet must not keep the app from starting.
  console.error("[db] schema check failed:", error.message);
  await client.end().catch(() => {});
  process.exit(0);
}

// Idempotent schema patches for databases that already existed before a
// column or table was added to shared/schema.ts. An existing database never
// re-runs migrations/0000_init.sql, so without these a new column stays
// missing and every query that selects the table fails — login returns 500,
// leaderboards and player lists error, and the NPC roster can never be
// created or refreshed. Every statement below is safe to run on each boot.
const SCHEMA_PATCHES = [
  // Added with the PvP record split (tower/NPC fights no longer count as PvP).
  `ALTER TABLE public.accounts ADD COLUMN IF NOT EXISTS pvp_wins integer NOT NULL DEFAULT 0`,
  `ALTER TABLE public.accounts ADD COLUMN IF NOT EXISTS pvp_losses integer NOT NULL DEFAULT 0`,
  // Player inbox (admin announcements and game updates).
  `CREATE TABLE IF NOT EXISTS public.player_inbox (
     id varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
     account_id varchar NOT NULL,
     title text NOT NULL,
     body text NOT NULL,
     category text NOT NULL DEFAULT 'announcement',
     from_name text NOT NULL DEFAULT 'Legends of Valor',
     is_read boolean NOT NULL DEFAULT false,
     created_at timestamp NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS player_inbox_account_id_idx ON public.player_inbox (account_id)`,
  // Claim ledger behind the starter reward, objective payouts and comeback bonus.
  `CREATE TABLE IF NOT EXISTS public.player_claims (
     id varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
     account_id varchar NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
     claim_key text NOT NULL,
     gold bigint NOT NULL DEFAULT 0,
     claimed_at timestamp NOT NULL DEFAULT now()
   )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS player_claims_account_key_idx ON public.player_claims (account_id, claim_key)`,
  // Quest columns added after the first release. A database created before them
  // never gets them from migrations/, and every quest read and insert selects
  // the whole row — so one missing column makes the admin quest list fail and
  // both quick-start and custom quest creation return a 500.
  `ALTER TABLE public.quests ADD COLUMN IF NOT EXISTS expires_at timestamp`,
  `ALTER TABLE public.quests ADD COLUMN IF NOT EXISTS recurring_type text NOT NULL DEFAULT 'none'`,
  `ALTER TABLE public.quests ADD COLUMN IF NOT EXISTS last_reset_at timestamp`,
  `ALTER TABLE public.quests ADD COLUMN IF NOT EXISTS is_quick_start boolean NOT NULL DEFAULT false`,
  // Quest reward payout requests: players ask, admins review the server-side
  // verification snapshot, and approving pays the quest out exactly once.
  `CREATE TABLE IF NOT EXISTS public.quest_reward_requests (
     id varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
     quest_id varchar NOT NULL REFERENCES public.quests(id) ON DELETE CASCADE,
     assignment_id varchar NOT NULL REFERENCES public.quest_assignments(id) ON DELETE CASCADE,
     account_id varchar NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
     status text NOT NULL DEFAULT 'pending',
     checks jsonb NOT NULL DEFAULT '[]'::jsonb,
     note text,
     reviewed_by varchar REFERENCES public.accounts(id),
     reviewed_at timestamp,
     created_at timestamp NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS quest_reward_requests_account_idx ON public.quest_reward_requests (account_id)`,
  `CREATE INDEX IF NOT EXISTS quest_reward_requests_status_idx ON public.quest_reward_requests (status)`,
  // Seasonal events: the Winter Festival stores per-player progress in
  // event_progress and the event/boss/map-theme state in game_settings. Both
  // arrived in migrations/0001, which only runs on a brand-new database, so a
  // database created before the festival has neither table and every
  // /api/christmas/* and /api/game-theme call fails with
  // `relation "event_progress" does not exist`.
  `CREATE TABLE IF NOT EXISTS public.event_progress (
     id varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
     account_id varchar NOT NULL,
     event_id text NOT NULL,
     score integer NOT NULL DEFAULT 0,
     gifts_opened integer NOT NULL DEFAULT 0,
     boss_damage integer NOT NULL DEFAULT 0,
     claimed_tiers jsonb NOT NULL DEFAULT '[]'::jsonb,
     last_collect_at timestamp,
     last_throw_at timestamp,
     last_gift_at timestamp,
     updated_at timestamp NOT NULL DEFAULT now()
   )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS event_progress_account_event_idx ON public.event_progress (account_id, event_id)`,
  `CREATE TABLE IF NOT EXISTS public.game_settings (
     key text PRIMARY KEY NOT NULL,
     value jsonb NOT NULL DEFAULT '{}'::jsonb,
     updated_at timestamp NOT NULL DEFAULT now()
   )`,
  `DO $$ BEGIN
     ALTER TABLE public.event_progress
       ADD CONSTRAINT event_progress_account_id_accounts_id_fk
       FOREIGN KEY (account_id) REFERENCES public.accounts(id)
       ON DELETE CASCADE ON UPDATE NO ACTION;
   EXCEPTION WHEN duplicate_object THEN NULL;
   END $$`,
  // Reforging level on gear (added with the gear/gem overhaul).
  `ALTER TABLE public.inventory_items ADD COLUMN IF NOT EXISTS upgrade_level integer NOT NULL DEFAULT 0`,
  // Pet exp as bigint: extended-tower wins award `globalLevel * 100` exp, which
  // passes the int4 ceiling and made the whole NPC battle request fail with
  // `value "..." is out of range for type integer` once a pet got close to it.
  `ALTER TABLE public.pets ALTER COLUMN exp TYPE bigint USING exp::bigint`,
  // Deepest tower floor ever reached (survives prestige resets; powers the skip).
  `ALTER TABLE public.accounts ADD COLUMN IF NOT EXISTS highest_npc_floor integer NOT NULL DEFAULT 1`,
  `UPDATE public.accounts SET highest_npc_floor = npc_floor WHERE highest_npc_floor < npc_floor`,
  // One artifact per player (granted at Mythical Legend ★1) and its ten
  // Mythical-Legend-only sockets.
  `ALTER TABLE public.accounts ADD COLUMN IF NOT EXISTS artifact_id text`,
  `ALTER TABLE public.accounts ADD COLUMN IF NOT EXISTS artifact_slots jsonb NOT NULL DEFAULT '[]'::jsonb`,
  `DO $$ BEGIN
     ALTER TABLE public.player_inbox
       ADD CONSTRAINT player_inbox_account_id_accounts_id_fk
       FOREIGN KEY (account_id) REFERENCES public.accounts(id)
       ON DELETE CASCADE ON UPDATE NO ACTION;
   EXCEPTION WHEN duplicate_object THEN NULL;
   END $$`,
];

async function applySchemaPatches() {
  try {
    await client.query("BEGIN");
    await client.query("SET LOCAL search_path TO public");
    for (const statement of SCHEMA_PATCHES) {
      await client.query(statement);
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("[db] schema patch failed:", error.message);
    await client.end().catch(() => {});
    process.exit(1);
  }
}

if (schemaPresent) {
  await applySchemaPatches();
  console.log("[db] schema already present — patches applied");
  await client.end().catch(() => {});
  process.exit(0);
}

const migrationsDir = fileURLToPath(new URL("../migrations", import.meta.url));
const files = readdirSync(migrationsDir)
  .filter((name) => name.endsWith(".sql"))
  .sort();

if (files.length === 0) {
  console.error(`[db] no SQL migrations found in ${migrationsDir}`);
  await client.end().catch(() => {});
  process.exit(1);
}

console.log(`[db] empty database detected — applying ${files.length} migration(s)`);

try {
  await client.query("BEGIN");
  // Pin the target schema: the SQL creates tables unqualified, so it must not
  // depend on the role's default search_path.
  await client.query("SET LOCAL search_path TO public");
  let applied = 0;
  for (const name of files) {
    const sql = readFileSync(path.join(migrationsDir, name), "utf8");
    const statements = sql
      .split("--> statement-breakpoint")
      .map((statement) => statement.trim())
      .filter(Boolean);
    for (const statement of statements) {
      await client.query(statement);
      applied += 1;
    }
  }
  await client.query("COMMIT");
  console.log(`[db] schema created (${applied} statements)`);
} catch (error) {
  await client.query("ROLLBACK").catch(() => {});
  // Fail the deploy loudly: serving a page whose every query errors is worse
  // than a deploy that reports the migration problem.
  console.error("[db] schema creation failed:", error.message);
  await client.end().catch(() => {});
  process.exit(1);
}

const check = await client
  .query("select count(*)::int as n from information_schema.tables where table_schema = 'public'")
  .catch(() => null);
if (check) {
  console.log(`[db] public tables now: ${check.rows[0].n}`);
}
await client.end().catch(() => {});
