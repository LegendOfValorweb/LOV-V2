-- Quest reward payout requests. Idempotent like 0001: applied to a fresh
-- database after the earlier migrations, and the same DDL backs the runtime
-- patch in script/ensure-db.mjs for databases that already existed.
CREATE TABLE IF NOT EXISTS "quest_reward_requests" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"quest_id" varchar NOT NULL,
	"assignment_id" varchar NOT NULL,
	"account_id" varchar NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"checks" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"note" text,
	"reviewed_by" varchar,
	"reviewed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
	ALTER TABLE "quest_reward_requests" ADD CONSTRAINT "quest_reward_requests_quest_id_quests_id_fk" FOREIGN KEY ("quest_id") REFERENCES "public"."quests"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
	ALTER TABLE "quest_reward_requests" ADD CONSTRAINT "quest_reward_requests_assignment_id_quest_assignments_id_fk" FOREIGN KEY ("assignment_id") REFERENCES "public"."quest_assignments"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
	ALTER TABLE "quest_reward_requests" ADD CONSTRAINT "quest_reward_requests_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
	ALTER TABLE "quest_reward_requests" ADD CONSTRAINT "quest_reward_requests_reviewed_by_accounts_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."accounts"("id") ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "quest_reward_requests_account_idx" ON "quest_reward_requests" USING btree ("account_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "quest_reward_requests_status_idx" ON "quest_reward_requests" USING btree ("status");
