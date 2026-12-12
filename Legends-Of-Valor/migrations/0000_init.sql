CREATE TABLE "accounts" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"username" text NOT NULL,
	"password" text NOT NULL,
	"role" text NOT NULL,
	"race" text,
	"gender" text,
	"portrait" text,
	"gold" bigint DEFAULT 10000 NOT NULL,
	"rubies" bigint DEFAULT 0 NOT NULL,
	"soul_shards" bigint DEFAULT 0 NOT NULL,
	"focused_shards" bigint DEFAULT 0 NOT NULL,
	"training_points" bigint DEFAULT 0 NOT NULL,
	"pet_exp" bigint DEFAULT 0 NOT NULL,
	"runes" bigint DEFAULT 0 NOT NULL,
	"soul_gins" bigint DEFAULT 0 NOT NULL,
	"beak_coins" bigint DEFAULT 0 NOT NULL,
	"valor_tokens" bigint DEFAULT 0 NOT NULL,
	"bait" bigint DEFAULT 0 NOT NULL,
	"crafting_mats" bigint DEFAULT 0 NOT NULL,
	"mystic_shards" bigint DEFAULT 0 NOT NULL,
	"pet_eggs" bigint DEFAULT 0 NOT NULL,
	"rare_pet_eggs" bigint DEFAULT 0 NOT NULL,
	"epic_pet_eggs" bigint DEFAULT 0 NOT NULL,
	"mythic_pet_eggs" bigint DEFAULT 0 NOT NULL,
	"skin_tickets" bigint DEFAULT 0 NOT NULL,
	"rare_skin_tickets" bigint DEFAULT 0 NOT NULL,
	"epic_skin_tickets" bigint DEFAULT 0 NOT NULL,
	"mythic_skin_tickets" bigint DEFAULT 0 NOT NULL,
	"unlocked_skins" text[] DEFAULT ARRAY[]::text[],
	"active_buffs" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"genetic_traits" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"vip_until" timestamp,
	"pets" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"rank" text DEFAULT 'Novice' NOT NULL,
	"wins" integer DEFAULT 0 NOT NULL,
	"losses" integer DEFAULT 0 NOT NULL,
	"pvp_wins" integer DEFAULT 0 NOT NULL,
	"pvp_losses" integer DEFAULT 0 NOT NULL,
	"stats" jsonb DEFAULT '{"Str":10,"Def":10,"Spd":10,"Int":10,"Luck":10,"Pot":0}'::jsonb NOT NULL,
	"equipped" jsonb DEFAULT '{"weapon":null,"armor":null,"accessory1":null,"accessory2":null}'::jsonb NOT NULL,
	"reputation_data" jsonb DEFAULT '{}'::jsonb,
	"npc_floor" integer DEFAULT 1 NOT NULL,
	"npc_level" integer DEFAULT 1 NOT NULL,
	"equipped_pet_id" varchar,
	"last_active" timestamp DEFAULT now(),
	"story_act" integer DEFAULT 1 NOT NULL,
	"story_checkpoint" text,
	"is_dead" boolean DEFAULT false NOT NULL,
	"ghost_state" boolean DEFAULT false NOT NULL,
	"last_death_time" timestamp,
	"death_count" integer DEFAULT 0 NOT NULL,
	"revive_tokens" integer DEFAULT 1 NOT NULL,
	"respawn_location" text DEFAULT 'base' NOT NULL,
	"weakness_debuff_expires" timestamp,
	"peace_shield_expires" timestamp,
	"army_last_checked_at" timestamp,
	"army_last_raid_at" timestamp,
	"base_tier" integer DEFAULT 1 NOT NULL,
	"base_skin" text DEFAULT 'default',
	"base_room_levels" jsonb DEFAULT '{"storage":1,"weapon_locker":1,"rest":1,"crafting":1,"training":1,"vault":1,"defenses":1}'::jsonb NOT NULL,
	"trophies" text[] DEFAULT ARRAY[]::text[],
	"offline_training_stat" text,
	"offline_training_started_at" timestamp,
	"vault_gold" bigint DEFAULT 0 NOT NULL,
	"last_vault_interest" timestamp DEFAULT now(),
	"equipped_character_skin" text DEFAULT 'default',
	"equipped_pet_skin" text DEFAULT 'default',
	"equipped_bird_skin" text DEFAULT 'default',
	"energy" integer DEFAULT 50 NOT NULL,
	"max_energy" integer DEFAULT 50 NOT NULL,
	"last_energy_update" timestamp DEFAULT now(),
	"current_session_id" text,
	"last_combat_time" timestamp,
	"heritage_count" integer DEFAULT 0 NOT NULL,
	"heritage_bonus_percent" integer DEFAULT 0 NOT NULL,
	"daily_fish_caught" integer DEFAULT 0 NOT NULL,
	"last_fishing_reset" timestamp DEFAULT now(),
	"daily_pet_feed_gain" integer DEFAULT 0 NOT NULL,
	"last_pet_feed_reset" timestamp DEFAULT now(),
	"equipped_race_active" text,
	"equipped_race_passive" text,
	"custom_skill_names" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"mercenary_slots" integer DEFAULT 1 NOT NULL,
	"mercenary_income_collected" bigint DEFAULT 0 NOT NULL,
	"unity_coins" bigint DEFAULT 0 NOT NULL,
	"unity_quest_contributions" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"human_shards" integer DEFAULT 0 NOT NULL,
	"elf_shards" integer DEFAULT 0 NOT NULL,
	"dwarf_shards" integer DEFAULT 0 NOT NULL,
	"orc_shards" integer DEFAULT 0 NOT NULL,
	"beastfolk_shards" integer DEFAULT 0 NOT NULL,
	"mystic_shards_count" integer DEFAULT 0 NOT NULL,
	"fae_shards" integer DEFAULT 0 NOT NULL,
	"elemental_shards" integer DEFAULT 0 NOT NULL,
	"undead_shards" integer DEFAULT 0 NOT NULL,
	"demon_shards" integer DEFAULT 0 NOT NULL,
	"draconic_shards" integer DEFAULT 0 NOT NULL,
	"celestial_shards" integer DEFAULT 0 NOT NULL,
	"aquatic_shards" integer DEFAULT 0 NOT NULL,
	"titan_shards" integer DEFAULT 0 NOT NULL,
	"unlocked_recipes" text[] DEFAULT ARRAY[]::text[],
	"login_streak" integer DEFAULT 0 NOT NULL,
	"last_login_date" text,
	"combat_log" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"prestige_level" integer DEFAULT 0 NOT NULL,
	"prestige_tokens" integer DEFAULT 0 NOT NULL,
	"permanent_stat_bonus" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "accounts_username_unique" UNIQUE("username")
);
--> statement-breakpoint
CREATE TABLE "activity_feed" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type" text NOT NULL,
	"account_id" varchar,
	"account_name" text,
	"message" text NOT NULL,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ai_admin_requests" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" varchar NOT NULL,
	"request_type" text NOT NULL,
	"message" text NOT NULL,
	"ai_response" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"resolved_at" timestamp,
	"resolved_by" varchar
);
--> statement-breakpoint
CREATE TABLE "armies" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" varchar NOT NULL,
	"soldier_type" text NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	"level" integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "army_raids" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"attacker_id" varchar NOT NULL,
	"defender_id" varchar NOT NULL,
	"started_at" timestamp DEFAULT now() NOT NULL,
	"winner" text DEFAULT 'defender' NOT NULL,
	"attacker_army_snapshot" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"defender_army_snapshot" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"events" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"attacker_losses" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"defender_losses" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"gold_looted" bigint DEFAULT 0 NOT NULL,
	"base_damage_dealt" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "army_training_queue" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" varchar NOT NULL,
	"soldier_type" text NOT NULL,
	"count" integer NOT NULL,
	"started_at" timestamp DEFAULT now() NOT NULL,
	"completes_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "auction_bids" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"auction_id" varchar NOT NULL,
	"bidder_id" varchar NOT NULL,
	"amount" bigint NOT NULL,
	"is_auto_bid" boolean DEFAULT false NOT NULL,
	"max_auto_bid" bigint,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "auctions" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seller_id" varchar,
	"type" text DEFAULT 'gold' NOT NULL,
	"item_type" text DEFAULT 'item' NOT NULL,
	"item_id" text NOT NULL,
	"starting_price" bigint NOT NULL,
	"min_increment" bigint DEFAULT 1 NOT NULL,
	"current_bid" bigint DEFAULT 0 NOT NULL,
	"highest_bidder_id" varchar,
	"status" text DEFAULT 'active' NOT NULL,
	"tax_paid" bigint DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"end_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "birds" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" varchar NOT NULL,
	"name" text NOT NULL,
	"tier" text DEFAULT 'egg' NOT NULL,
	"element" text DEFAULT 'Air',
	"exp" integer DEFAULT 0 NOT NULL,
	"stats" jsonb DEFAULT '{"Def":1,"Spd":1,"resourceLuck":0,"carryBoost":0}'::jsonb NOT NULL,
	"skin" text DEFAULT 'default',
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bounties" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"placed_by" varchar NOT NULL,
	"target_id" varchar NOT NULL,
	"gold_reward" integer NOT NULL,
	"reason" text,
	"claimed_by" varchar,
	"claimed_at" timestamp,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"status" varchar DEFAULT 'active' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "casino_history" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" varchar NOT NULL,
	"game" text NOT NULL,
	"bet_amount" bigint NOT NULL,
	"bet_choice" text,
	"outcome" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"payout" bigint NOT NULL,
	"net_gain" bigint NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "challenges" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"challenger_id" varchar NOT NULL,
	"challenged_id" varchar NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"winner_id" varchar,
	"combat_state" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"accepted_at" timestamp,
	"completed_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "conversations" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "coop_sessions" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"host_id" varchar NOT NULL,
	"guest_id" varchar,
	"session_name" text NOT NULL,
	"status" text DEFAULT 'waiting' NOT NULL,
	"shared_history" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"current_scenario" jsonb,
	"encounter_phase" text DEFAULT 'exploration' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dimension_portals" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" varchar,
	"dimension_id" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"expires_at" timestamp NOT NULL,
	"max_uses" integer DEFAULT 1 NOT NULL,
	"uses_left" integer DEFAULT 1 NOT NULL,
	"source" text DEFAULT 'random' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dimension_runs" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" varchar NOT NULL,
	"portal_id" varchar,
	"dimension_id" text NOT NULL,
	"started_at" timestamp DEFAULT now() NOT NULL,
	"completed_at" timestamp,
	"status" text DEFAULT 'active' NOT NULL,
	"current_encounter" integer DEFAULT 0 NOT NULL,
	"total_encounters" integer DEFAULT 5 NOT NULL,
	"encounter_results" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"gold_earned" bigint DEFAULT 0 NOT NULL,
	"shard_earned" integer DEFAULT 0 NOT NULL,
	"player_hp_carried" integer DEFAULT 0 NOT NULL,
	"player_max_hp" integer DEFAULT 100 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "event_registrations" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" varchar NOT NULL,
	"account_id" varchar NOT NULL,
	"registered_at" timestamp DEFAULT now() NOT NULL,
	"is_auto_registered" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"start_date" timestamp NOT NULL,
	"end_date" timestamp,
	"is_mandatory" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"created_by" varchar NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fish" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" varchar NOT NULL,
	"name" text NOT NULL,
	"rarity" text DEFAULT 'common' NOT NULL,
	"element" text,
	"stats" jsonb DEFAULT '{"Str":0,"Spd":0,"Luck":0,"ElementalPower":0}'::jsonb NOT NULL,
	"caught_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "guild_applications" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"guild_id" varchar NOT NULL,
	"applicant_id" varchar NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "guild_battles" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"challenger_guild_id" varchar NOT NULL,
	"challenged_guild_id" varchar NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"challenger_fighters" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"challenged_fighters" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"current_round" integer DEFAULT 0 NOT NULL,
	"challenger_score" integer DEFAULT 0 NOT NULL,
	"challenged_score" integer DEFAULT 0 NOT NULL,
	"challenger_current_index" integer DEFAULT 0 NOT NULL,
	"challenged_current_index" integer DEFAULT 0 NOT NULL,
	"winner_id" varchar,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"completed_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "guild_chat" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"guild_id" varchar NOT NULL,
	"sender_id" varchar NOT NULL,
	"sender_name" text NOT NULL,
	"message" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "guild_invites" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"guild_id" varchar NOT NULL,
	"account_id" varchar NOT NULL,
	"invited_by" varchar NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "guild_members" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"guild_id" varchar NOT NULL,
	"account_id" varchar NOT NULL,
	"role" text DEFAULT 'member' NOT NULL,
	"joined_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "guild_members_account_id_unique" UNIQUE("account_id")
);
--> statement-breakpoint
CREATE TABLE "guild_quest_contributions" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"quest_id" varchar NOT NULL,
	"account_id" varchar NOT NULL,
	"amount" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "guild_quests" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"guild_id" varchar,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"type" text NOT NULL,
	"target_amount" integer NOT NULL,
	"current_amount" integer DEFAULT 0 NOT NULL,
	"reward_unity_coins" integer DEFAULT 0 NOT NULL,
	"reward_gold" bigint DEFAULT 0 NOT NULL,
	"reward_guild_exp" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"expires_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "guild_vault_logs" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"guild_id" varchar NOT NULL,
	"account_id" varchar NOT NULL,
	"player_name" text NOT NULL,
	"action" text NOT NULL,
	"resource" text,
	"quantity" integer,
	"item_id" text,
	"item_name" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "guilds" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"master_id" varchar NOT NULL,
	"bank" jsonb DEFAULT '{"gold":0,"rubies":0,"soulShards":0,"focusedShards":0,"runes":0,"trainingPoints":0,"beakCoins":0,"valorTokens":0}'::jsonb NOT NULL,
	"dungeon_floor" integer DEFAULT 1 NOT NULL,
	"dungeon_level" integer DEFAULT 1 NOT NULL,
	"unity_coins" bigint DEFAULT 0 NOT NULL,
	"dungeons_completed" integer DEFAULT 0 NOT NULL,
	"guild_buffs" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"wins" integer DEFAULT 0 NOT NULL,
	"level" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"experience" bigint DEFAULT 0 NOT NULL,
	CONSTRAINT "guilds_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "hell_zone_participants" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" varchar NOT NULL,
	"account_id" varchar NOT NULL,
	"hp" integer NOT NULL,
	"max_hp" integer NOT NULL,
	"kills" integer DEFAULT 0 NOT NULL,
	"is_eliminated" boolean DEFAULT false NOT NULL,
	"last_action_at" timestamp DEFAULT now() NOT NULL,
	"joined_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hell_zone_sessions" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"is_active" boolean DEFAULT false NOT NULL,
	"round" integer DEFAULT 1 NOT NULL,
	"safe_zone_size" integer DEFAULT 100 NOT NULL,
	"started_at" timestamp DEFAULT now() NOT NULL,
	"winner_id" varchar
);
--> statement-breakpoint
CREATE TABLE "inventory_items" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" varchar NOT NULL,
	"item_id" text NOT NULL,
	"stats" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"durability" integer DEFAULT 100 NOT NULL,
	"max_durability" integer DEFAULT 100 NOT NULL,
	"purchased_at" timestamp DEFAULT now() NOT NULL,
	"sockets" integer DEFAULT 0 NOT NULL,
	"gems" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"enchantments" jsonb DEFAULT '[]'::jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "leaderboard_cache" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type" text NOT NULL,
	"data" jsonb NOT NULL,
	"refreshed_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "leaderboard_entries" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type" text NOT NULL,
	"account_id" varchar,
	"guild_id" varchar,
	"score" bigint DEFAULT 0 NOT NULL,
	"rank" integer,
	"season" integer DEFAULT 1 NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "messages" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"conversation_id" varchar NOT NULL,
	"role" text NOT NULL,
	"content" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "monster_spawn_log" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" varchar NOT NULL,
	"zone_id" text NOT NULL,
	"monster_name" text NOT NULL,
	"monster_element" text NOT NULL,
	"monster_level" integer NOT NULL,
	"is_boss" boolean DEFAULT false NOT NULL,
	"source" text NOT NULL,
	"weather" text NOT NULL,
	"defeated" boolean DEFAULT false NOT NULL,
	"gold_reward" integer DEFAULT 0 NOT NULL,
	"spawned_at" timestamp DEFAULT now() NOT NULL,
	"completed_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "pet_battles" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"challenger_id" varchar NOT NULL,
	"challenged_id" varchar NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"challenger_pets" text[] DEFAULT ARRAY[]::text[] NOT NULL,
	"challenged_pets" text[] DEFAULT ARRAY[]::text[] NOT NULL,
	"current_round" integer DEFAULT 1 NOT NULL,
	"challenger_wins" integer DEFAULT 0 NOT NULL,
	"challenged_wins" integer DEFAULT 0 NOT NULL,
	"winner_id" varchar,
	"gold_wager" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"completed_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "pets" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" varchar NOT NULL,
	"name" text NOT NULL,
	"element" text DEFAULT 'Fire' NOT NULL,
	"elements" text[] DEFAULT ARRAY['Fire']::text[],
	"tier" text DEFAULT 'egg' NOT NULL,
	"exp" integer DEFAULT 0 NOT NULL,
	"stats" jsonb DEFAULT '{"Str":1,"Spd":1,"Luck":1,"ElementalPower":1}'::jsonb NOT NULL,
	"bond_level" integer DEFAULT 0 NOT NULL,
	"rebirth_count" integer DEFAULT 0 NOT NULL,
	"personality" text DEFAULT 'loyal',
	"skin" text DEFAULT 'default',
	"is_fainted" boolean DEFAULT false NOT NULL,
	"mutation_trait" text,
	"abilities" jsonb DEFAULT '[]'::jsonb,
	"temp_element" text,
	"temp_element_expires" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"mercenary_until" timestamp,
	"mercenary_reward_gold" bigint DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE "player_achievements" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" varchar NOT NULL,
	"achievement_id" text NOT NULL,
	"unlocked_at" timestamp DEFAULT now() NOT NULL,
	"claimed" boolean DEFAULT false NOT NULL,
	"claimed_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "player_badges" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" varchar NOT NULL,
	"badge_id" text NOT NULL,
	"badge_type" text NOT NULL,
	"name" text NOT NULL,
	"icon" text DEFAULT 'shield' NOT NULL,
	"earned_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "player_modifiers" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" varchar NOT NULL,
	"modifier_id" text NOT NULL,
	"quantity" integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "player_quests" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" varchar NOT NULL,
	"template_id" text NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"category" text DEFAULT 'combat' NOT NULL,
	"difficulty" text DEFAULT 'easy' NOT NULL,
	"objective" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"rewards" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"accepted_at" timestamp DEFAULT now() NOT NULL,
	"completed_at" timestamp,
	"expires_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "player_skills" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" varchar NOT NULL,
	"skill_id" text NOT NULL,
	"is_equipped" boolean DEFAULT false NOT NULL,
	"acquired_at" timestamp DEFAULT now() NOT NULL,
	"source" text DEFAULT 'auction' NOT NULL,
	"upgrade_level" integer DEFAULT 0 NOT NULL,
	"attached_modifiers" jsonb DEFAULT '[]'::jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "player_snapshots" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" varchar NOT NULL,
	"captured_at" timestamp DEFAULT now() NOT NULL,
	"username" text NOT NULL,
	"race" text DEFAULT 'human',
	"gender" text DEFAULT 'male',
	"portrait" text,
	"rank" text DEFAULT 'Novice' NOT NULL,
	"prestige_level" integer DEFAULT 0 NOT NULL,
	"stats" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"skills" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"strategy_profile" text DEFAULT 'balanced' NOT NULL,
	"hp" integer DEFAULT 100 NOT NULL,
	"echo_wins" integer DEFAULT 0 NOT NULL,
	"echo_losses" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "player_snapshots_account_id_unique" UNIQUE("account_id")
);
--> statement-breakpoint
CREATE TABLE "player_storylines" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" varchar NOT NULL,
	"current_chapter" integer DEFAULT 1 NOT NULL,
	"current_act" integer DEFAULT 1 NOT NULL,
	"guide_personality" text DEFAULT 'friendly' NOT NULL,
	"tutorial_completed" boolean DEFAULT false NOT NULL,
	"story_progress" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"conversation_history" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"pending_rewards" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "player_storylines_account_id_unique" UNIQUE("account_id")
);
--> statement-breakpoint
CREATE TABLE "player_titles" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" varchar NOT NULL,
	"title_id" text NOT NULL,
	"category" text NOT NULL,
	"name" text NOT NULL,
	"is_equipped" boolean DEFAULT false NOT NULL,
	"earned_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "prestige_history" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" varchar NOT NULL,
	"prestige_level" integer NOT NULL,
	"previous_rank" text NOT NULL,
	"gold_kept" bigint DEFAULT 0 NOT NULL,
	"prestiged_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "quest_assignments" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"quest_id" varchar NOT NULL,
	"account_id" varchar NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"accepted_at" timestamp,
	"completed_at" timestamp,
	"rewarded_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "quests" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"rewards" jsonb NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_by" varchar NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"expires_at" timestamp,
	"recurring_type" text DEFAULT 'none' NOT NULL,
	"last_reset_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "recipes" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"result_item_id" text NOT NULL,
	"tier" text NOT NULL,
	"required_rank" text NOT NULL,
	"ingredients" jsonb NOT NULL,
	"gold_cost" integer DEFAULT 0 NOT NULL,
	"description" text
);
--> statement-breakpoint
CREATE TABLE "server_achievements" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"achievement_key" text NOT NULL,
	"display_name" text NOT NULL,
	"category" text NOT NULL,
	"description" text NOT NULL,
	"holder_account_id" varchar,
	"holder_username" text,
	"holder_race" text,
	"achieved_at" timestamp,
	"context_value" text,
	CONSTRAINT "server_achievements_achievement_key_unique" UNIQUE("achievement_key")
);
--> statement-breakpoint
CREATE TABLE "shard_events" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"shard_id" varchar NOT NULL,
	"event_type" text NOT NULL,
	"triggered_by" varchar,
	"zone" text,
	"timestamp" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "shards" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"shard_type" text NOT NULL,
	"owner_id" varchar,
	"guild_id" varchar,
	"is_physical" boolean DEFAULT true NOT NULL,
	"collected_at" timestamp DEFAULT now() NOT NULL,
	"zone" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "skill_auctions" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"skill_id" text NOT NULL,
	"status" text DEFAULT 'queued' NOT NULL,
	"start_at" timestamp,
	"end_at" timestamp,
	"winning_bid_id" varchar,
	"winner_id" varchar,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "skill_bids" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"auction_id" varchar NOT NULL,
	"bidder_id" varchar NOT NULL,
	"amount" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "skill_tree_nodes" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" varchar NOT NULL,
	"node_id" text NOT NULL,
	"unlocked_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "soul_links" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"player1_id" varchar NOT NULL,
	"player2_id" varchar NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"stat_share_percent" integer DEFAULT 10 NOT NULL,
	"gold_cost_each" bigint DEFAULT 50000 NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tournament_betting" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tournament_id" text NOT NULL,
	"match_id" integer NOT NULL,
	"account_id" varchar NOT NULL,
	"target_player_id" text NOT NULL,
	"amount" integer NOT NULL,
	"odds" text DEFAULT '1.0' NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"payout" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trade_history" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"trade_id" varchar NOT NULL,
	"initiator_id" varchar NOT NULL,
	"recipient_id" varchar NOT NULL,
	"initiator_items" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"recipient_items" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" text NOT NULL,
	"completed_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trade_items" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"trade_id" varchar NOT NULL,
	"owner_id" varchar NOT NULL,
	"type" text NOT NULL,
	"ref_id" varchar NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trades" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"initiator_id" varchar NOT NULL,
	"recipient_id" varchar NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"initiator_accepted" boolean DEFAULT false NOT NULL,
	"recipient_accepted" boolean DEFAULT false NOT NULL,
	"time_lock_until" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"completed_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "valorpedia_discoveries" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" varchar NOT NULL,
	"category" text NOT NULL,
	"entry_id" text NOT NULL,
	"discovered_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "valorpedia_milestones_claimed" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" varchar NOT NULL,
	"milestone_id" text NOT NULL,
	"claimed_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "world_boss_damage" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"boss_id" varchar NOT NULL,
	"account_id" varchar NOT NULL,
	"damage" bigint DEFAULT 0 NOT NULL,
	"attack_count" integer DEFAULT 0 NOT NULL,
	"last_hit_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "world_bosses" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"type" text NOT NULL,
	"rank" text NOT NULL,
	"hp" bigint NOT NULL,
	"max_hp" bigint NOT NULL,
	"stats" jsonb NOT NULL,
	"elements" text[] DEFAULT ARRAY[]::text[] NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"spawned_at" timestamp DEFAULT now() NOT NULL,
	"expires_at" timestamp NOT NULL,
	"defeated_at" timestamp,
	"location" text DEFAULT 'World' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "world_events" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type_id" text NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"effects" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"started_at" timestamp DEFAULT now() NOT NULL,
	"expires_at" timestamp NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "zone_conquests" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"zone_id" varchar NOT NULL,
	"guild_id" varchar,
	"conquered_at" timestamp DEFAULT now(),
	"tax_rate" integer DEFAULT 5 NOT NULL,
	"defense_points" integer DEFAULT 100 NOT NULL,
	CONSTRAINT "zone_conquests_zone_id_unique" UNIQUE("zone_id")
);
--> statement-breakpoint
CREATE TABLE "zone_dungeon_runs" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" varchar NOT NULL,
	"zone_id" text NOT NULL,
	"current_floor" integer DEFAULT 1 NOT NULL,
	"completed" boolean DEFAULT false NOT NULL,
	"total_gold_earned" integer DEFAULT 0 NOT NULL,
	"total_xp_earned" integer DEFAULT 0 NOT NULL,
	"monsters_defeated" integer DEFAULT 0 NOT NULL,
	"started_at" timestamp DEFAULT now() NOT NULL,
	"completed_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "zone_npc_progress" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" varchar NOT NULL,
	"npc_id" text NOT NULL,
	"defeat_count" integer DEFAULT 0 NOT NULL,
	"last_defeated_at" timestamp,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "activity_feed" ADD CONSTRAINT "activity_feed_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_admin_requests" ADD CONSTRAINT "ai_admin_requests_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_admin_requests" ADD CONSTRAINT "ai_admin_requests_resolved_by_accounts_id_fk" FOREIGN KEY ("resolved_by") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "armies" ADD CONSTRAINT "armies_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "army_raids" ADD CONSTRAINT "army_raids_attacker_id_accounts_id_fk" FOREIGN KEY ("attacker_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "army_raids" ADD CONSTRAINT "army_raids_defender_id_accounts_id_fk" FOREIGN KEY ("defender_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "army_training_queue" ADD CONSTRAINT "army_training_queue_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auction_bids" ADD CONSTRAINT "auction_bids_auction_id_auctions_id_fk" FOREIGN KEY ("auction_id") REFERENCES "public"."auctions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auction_bids" ADD CONSTRAINT "auction_bids_bidder_id_accounts_id_fk" FOREIGN KEY ("bidder_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auctions" ADD CONSTRAINT "auctions_seller_id_accounts_id_fk" FOREIGN KEY ("seller_id") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auctions" ADD CONSTRAINT "auctions_highest_bidder_id_accounts_id_fk" FOREIGN KEY ("highest_bidder_id") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "birds" ADD CONSTRAINT "birds_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bounties" ADD CONSTRAINT "bounties_placed_by_accounts_id_fk" FOREIGN KEY ("placed_by") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bounties" ADD CONSTRAINT "bounties_target_id_accounts_id_fk" FOREIGN KEY ("target_id") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bounties" ADD CONSTRAINT "bounties_claimed_by_accounts_id_fk" FOREIGN KEY ("claimed_by") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "casino_history" ADD CONSTRAINT "casino_history_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "challenges" ADD CONSTRAINT "challenges_challenger_id_accounts_id_fk" FOREIGN KEY ("challenger_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "challenges" ADD CONSTRAINT "challenges_challenged_id_accounts_id_fk" FOREIGN KEY ("challenged_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "challenges" ADD CONSTRAINT "challenges_winner_id_accounts_id_fk" FOREIGN KEY ("winner_id") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coop_sessions" ADD CONSTRAINT "coop_sessions_host_id_accounts_id_fk" FOREIGN KEY ("host_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coop_sessions" ADD CONSTRAINT "coop_sessions_guest_id_accounts_id_fk" FOREIGN KEY ("guest_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dimension_portals" ADD CONSTRAINT "dimension_portals_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dimension_runs" ADD CONSTRAINT "dimension_runs_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dimension_runs" ADD CONSTRAINT "dimension_runs_portal_id_dimension_portals_id_fk" FOREIGN KEY ("portal_id") REFERENCES "public"."dimension_portals"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_created_by_accounts_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fish" ADD CONSTRAINT "fish_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guild_applications" ADD CONSTRAINT "guild_applications_guild_id_guilds_id_fk" FOREIGN KEY ("guild_id") REFERENCES "public"."guilds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guild_applications" ADD CONSTRAINT "guild_applications_applicant_id_accounts_id_fk" FOREIGN KEY ("applicant_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guild_battles" ADD CONSTRAINT "guild_battles_challenger_guild_id_guilds_id_fk" FOREIGN KEY ("challenger_guild_id") REFERENCES "public"."guilds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guild_battles" ADD CONSTRAINT "guild_battles_challenged_guild_id_guilds_id_fk" FOREIGN KEY ("challenged_guild_id") REFERENCES "public"."guilds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guild_chat" ADD CONSTRAINT "guild_chat_guild_id_guilds_id_fk" FOREIGN KEY ("guild_id") REFERENCES "public"."guilds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guild_chat" ADD CONSTRAINT "guild_chat_sender_id_accounts_id_fk" FOREIGN KEY ("sender_id") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guild_invites" ADD CONSTRAINT "guild_invites_guild_id_guilds_id_fk" FOREIGN KEY ("guild_id") REFERENCES "public"."guilds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guild_invites" ADD CONSTRAINT "guild_invites_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guild_invites" ADD CONSTRAINT "guild_invites_invited_by_accounts_id_fk" FOREIGN KEY ("invited_by") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guild_members" ADD CONSTRAINT "guild_members_guild_id_guilds_id_fk" FOREIGN KEY ("guild_id") REFERENCES "public"."guilds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guild_members" ADD CONSTRAINT "guild_members_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guild_quest_contributions" ADD CONSTRAINT "guild_quest_contributions_quest_id_guild_quests_id_fk" FOREIGN KEY ("quest_id") REFERENCES "public"."guild_quests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guild_quest_contributions" ADD CONSTRAINT "guild_quest_contributions_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guild_quests" ADD CONSTRAINT "guild_quests_guild_id_guilds_id_fk" FOREIGN KEY ("guild_id") REFERENCES "public"."guilds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guild_vault_logs" ADD CONSTRAINT "guild_vault_logs_guild_id_guilds_id_fk" FOREIGN KEY ("guild_id") REFERENCES "public"."guilds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guild_vault_logs" ADD CONSTRAINT "guild_vault_logs_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guilds" ADD CONSTRAINT "guilds_master_id_accounts_id_fk" FOREIGN KEY ("master_id") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hell_zone_participants" ADD CONSTRAINT "hell_zone_participants_session_id_hell_zone_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."hell_zone_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hell_zone_participants" ADD CONSTRAINT "hell_zone_participants_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hell_zone_sessions" ADD CONSTRAINT "hell_zone_sessions_winner_id_accounts_id_fk" FOREIGN KEY ("winner_id") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inventory_items" ADD CONSTRAINT "inventory_items_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leaderboard_entries" ADD CONSTRAINT "leaderboard_entries_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leaderboard_entries" ADD CONSTRAINT "leaderboard_entries_guild_id_guilds_id_fk" FOREIGN KEY ("guild_id") REFERENCES "public"."guilds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_conversation_id_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."conversations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "monster_spawn_log" ADD CONSTRAINT "monster_spawn_log_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pet_battles" ADD CONSTRAINT "pet_battles_challenger_id_accounts_id_fk" FOREIGN KEY ("challenger_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pet_battles" ADD CONSTRAINT "pet_battles_challenged_id_accounts_id_fk" FOREIGN KEY ("challenged_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pets" ADD CONSTRAINT "pets_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_achievements" ADD CONSTRAINT "player_achievements_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_badges" ADD CONSTRAINT "player_badges_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_modifiers" ADD CONSTRAINT "player_modifiers_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_quests" ADD CONSTRAINT "player_quests_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_skills" ADD CONSTRAINT "player_skills_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_snapshots" ADD CONSTRAINT "player_snapshots_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_storylines" ADD CONSTRAINT "player_storylines_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_titles" ADD CONSTRAINT "player_titles_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prestige_history" ADD CONSTRAINT "prestige_history_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quest_assignments" ADD CONSTRAINT "quest_assignments_quest_id_quests_id_fk" FOREIGN KEY ("quest_id") REFERENCES "public"."quests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quest_assignments" ADD CONSTRAINT "quest_assignments_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quests" ADD CONSTRAINT "quests_created_by_accounts_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "server_achievements" ADD CONSTRAINT "server_achievements_holder_account_id_accounts_id_fk" FOREIGN KEY ("holder_account_id") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shard_events" ADD CONSTRAINT "shard_events_shard_id_shards_id_fk" FOREIGN KEY ("shard_id") REFERENCES "public"."shards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shard_events" ADD CONSTRAINT "shard_events_triggered_by_accounts_id_fk" FOREIGN KEY ("triggered_by") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shards" ADD CONSTRAINT "shards_owner_id_accounts_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shards" ADD CONSTRAINT "shards_guild_id_guilds_id_fk" FOREIGN KEY ("guild_id") REFERENCES "public"."guilds"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "skill_bids" ADD CONSTRAINT "skill_bids_auction_id_skill_auctions_id_fk" FOREIGN KEY ("auction_id") REFERENCES "public"."skill_auctions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "skill_bids" ADD CONSTRAINT "skill_bids_bidder_id_accounts_id_fk" FOREIGN KEY ("bidder_id") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "skill_tree_nodes" ADD CONSTRAINT "skill_tree_nodes_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "soul_links" ADD CONSTRAINT "soul_links_player1_id_accounts_id_fk" FOREIGN KEY ("player1_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "soul_links" ADD CONSTRAINT "soul_links_player2_id_accounts_id_fk" FOREIGN KEY ("player2_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tournament_betting" ADD CONSTRAINT "tournament_betting_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trade_items" ADD CONSTRAINT "trade_items_trade_id_trades_id_fk" FOREIGN KEY ("trade_id") REFERENCES "public"."trades"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trade_items" ADD CONSTRAINT "trade_items_owner_id_accounts_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trades" ADD CONSTRAINT "trades_initiator_id_accounts_id_fk" FOREIGN KEY ("initiator_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trades" ADD CONSTRAINT "trades_recipient_id_accounts_id_fk" FOREIGN KEY ("recipient_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "valorpedia_discoveries" ADD CONSTRAINT "valorpedia_discoveries_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "valorpedia_milestones_claimed" ADD CONSTRAINT "valorpedia_milestones_claimed_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "world_boss_damage" ADD CONSTRAINT "world_boss_damage_boss_id_world_bosses_id_fk" FOREIGN KEY ("boss_id") REFERENCES "public"."world_bosses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "world_boss_damage" ADD CONSTRAINT "world_boss_damage_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "zone_conquests" ADD CONSTRAINT "zone_conquests_guild_id_guilds_id_fk" FOREIGN KEY ("guild_id") REFERENCES "public"."guilds"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "zone_dungeon_runs" ADD CONSTRAINT "zone_dungeon_runs_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "zone_npc_progress" ADD CONSTRAINT "zone_npc_progress_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "casino_history_account_id_idx" ON "casino_history" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "challenges_challenger_id_idx" ON "challenges" USING btree ("challenger_id");--> statement-breakpoint
CREATE INDEX "challenges_challenged_id_idx" ON "challenges" USING btree ("challenged_id");--> statement-breakpoint
CREATE INDEX "challenges_status_idx" ON "challenges" USING btree ("status");--> statement-breakpoint
CREATE INDEX "event_reg_event_id_idx" ON "event_registrations" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "event_reg_account_id_idx" ON "event_registrations" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "guild_members_guild_id_idx" ON "guild_members" USING btree ("guild_id");--> statement-breakpoint
CREATE INDEX "inv_items_account_id_idx" ON "inventory_items" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "inv_items_item_id_idx" ON "inventory_items" USING btree ("item_id");--> statement-breakpoint
CREATE INDEX "pets_account_id_idx" ON "pets" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "skill_tree_nodes_account_id_idx" ON "skill_tree_nodes" USING btree ("account_id");--> statement-breakpoint
CREATE UNIQUE INDEX "skill_tree_nodes_account_node_uidx" ON "skill_tree_nodes" USING btree ("account_id","node_id");--> statement-breakpoint
CREATE UNIQUE INDEX "zone_npc_progress_account_npc_idx" ON "zone_npc_progress" USING btree ("account_id","npc_id");--> statement-breakpoint
CREATE TABLE "player_inbox" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" varchar NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"category" text DEFAULT 'announcement' NOT NULL,
	"from_name" text DEFAULT 'Legends of Valor' NOT NULL,
	"is_read" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);--> statement-breakpoint
ALTER TABLE "player_inbox" ADD CONSTRAINT "player_inbox_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "player_inbox_account_id_idx" ON "player_inbox" USING btree ("account_id");