// Creates the schema in a brand-new database on first boot.
//
// The project ships no migration files (the schema lives in shared/schema.ts
// and is applied with `drizzle-kit push`), so a freshly provisioned database
// used to start with no tables at all: the server boots and serves the page,
// but every query fails with `relation "accounts" does not exist` and login
// breaks. This step pushes the schema once, and only while the database is
// still empty, so later deploys never auto-apply destructive schema changes
// to a database that already holds player data.
import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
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
  // Never keep the app from starting because this check itself failed.
  console.error("[db] schema check failed:", error.message);
  await client.end().catch(() => {});
  process.exit(0);
}
await client.end().catch(() => {});

if (schemaPresent) {
  console.log("[db] schema already present — nothing to do");
  process.exit(0);
}

console.log("[db] empty database detected — creating schema");
const localBin = "node_modules/.bin/drizzle-kit";
const useLocal = existsSync(localBin);
const push = spawnSync(
  useLocal ? localBin : "npx",
  useLocal ? ["push", "--force"] : ["--yes", "drizzle-kit", "push", "--force"],
  { stdio: "inherit", env: process.env },
);

if (push.error) {
  console.error("[db] could not run drizzle-kit push:", push.error.message);
  process.exit(0);
}
if (push.status !== 0) {
  console.error(`[db] schema push failed with exit code ${push.status}`);
  process.exit(push.status ?? 1);
}
console.log("[db] schema created");
