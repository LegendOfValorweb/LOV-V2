import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

const isProduction = process.env.NODE_ENV === "production";

// Managed Postgres providers require SSL, but local and private-network
// databases (compose `db`, Railway's *.railway.internal) reject SSL
// handshakes. Override explicitly with DATABASE_SSL=true|false.
const dbHost = (() => {
  try {
    return new URL(process.env.DATABASE_URL!).hostname;
  } catch {
    return "";
  }
})();
const useSsl =
  process.env.DATABASE_SSL === "true" ||
  (process.env.DATABASE_SSL !== "false" &&
    isProduction &&
    !["localhost", "127.0.0.1", "db"].includes(dbHost) &&
    !dbHost.endsWith(".internal"));

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: useSsl ? { rejectUnauthorized: false } : false,
  // Pin the schema every connection reads from. Postgres resolves unqualified
  // names through search_path ("$user", public) first, so a database whose role
  // is `lov` (or that still carries a leftover `LOV` schema from an earlier
  // `drizzle-kit push`) would silently shadow the real tables with an empty or
  // partial copy. script/ensure-db.mjs creates the tables in `public`.
  options: "-c search_path=public",
  max: 20,                    // cap concurrent connections
  idleTimeoutMillis: 30_000,  // close idle connections after 30 s
  connectionTimeoutMillis: 5_000, // fail-fast if pool exhausted
});

export const db = drizzle(pool, { schema });
