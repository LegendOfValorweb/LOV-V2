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

if (schemaPresent) {
  console.log("[db] schema already present — nothing to do");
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
