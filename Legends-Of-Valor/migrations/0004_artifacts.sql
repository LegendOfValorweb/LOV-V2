-- Artifacts: one per player, granted at random the first time they reach
-- Mythical Legend ★1. `artifact_id` names the catalog entry
-- (shared/artifacts-data.ts); `artifact_slots` holds up to ten inventory item
-- UUIDs, all of which must be Mythical Legend tier gear. Idempotent like the
-- earlier migrations; the same DDL backs script/ensure-db.mjs for databases
-- that already existed.
ALTER TABLE public.accounts ADD COLUMN IF NOT EXISTS "artifact_id" text;
--> statement-breakpoint
ALTER TABLE public.accounts ADD COLUMN IF NOT EXISTS "artifact_slots" jsonb NOT NULL DEFAULT '[]'::jsonb;
