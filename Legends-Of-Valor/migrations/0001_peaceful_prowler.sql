-- Every statement is idempotent: this file is applied to a fresh database right
-- after 0000 (which already creates some of these objects) and its DDL also
-- backs the runtime patches in script/ensure-db.mjs for existing databases.
CREATE TABLE IF NOT EXISTS "event_progress" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" varchar NOT NULL,
	"event_id" text NOT NULL,
	"score" integer DEFAULT 0 NOT NULL,
	"gifts_opened" integer DEFAULT 0 NOT NULL,
	"boss_damage" integer DEFAULT 0 NOT NULL,
	"claimed_tiers" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"last_collect_at" timestamp,
	"last_throw_at" timestamp,
	"last_gift_at" timestamp,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "game_settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "player_claims" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" varchar NOT NULL,
	"claim_key" text NOT NULL,
	"gold" bigint DEFAULT 0 NOT NULL,
	"claimed_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "player_inbox" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" varchar NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"category" text DEFAULT 'announcement' NOT NULL,
	"from_name" text DEFAULT 'Legends of Valor' NOT NULL,
	"is_read" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "accounts" ADD COLUMN IF NOT EXISTS "pvp_wins" integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
ALTER TABLE "accounts" ADD COLUMN IF NOT EXISTS "pvp_losses" integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
ALTER TABLE "quests" ADD COLUMN IF NOT EXISTS "is_quick_start" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "event_progress" ADD CONSTRAINT "event_progress_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "player_claims" ADD CONSTRAINT "player_claims_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "player_inbox" ADD CONSTRAINT "player_inbox_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "event_progress_account_event_idx" ON "event_progress" USING btree ("account_id","event_id");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "player_claims_account_key_idx" ON "player_claims" USING btree ("account_id","claim_key");
