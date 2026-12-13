-- Deepest tower floor ever reached, kept across prestige resets so the
-- "skip ahead" option can jump back to floors the player already cleared.
-- Idempotent like 0001/0002: applied to a fresh database after the earlier
-- migrations, and the same DDL backs the runtime patch in script/ensure-db.mjs
-- for databases that already existed.
ALTER TABLE public.accounts ADD COLUMN IF NOT EXISTS "highest_npc_floor" integer NOT NULL DEFAULT 1;
--> statement-breakpoint
UPDATE public.accounts SET "highest_npc_floor" = "npc_floor" WHERE "highest_npc_floor" < "npc_floor";
