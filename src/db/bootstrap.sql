-- Auto-generated idempotent DuetBooth PostgreSQL schema bootstrap
CREATE TABLE IF NOT EXISTS "blocks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"blocker_id" uuid NOT NULL,
	"blocked_id" uuid NOT NULL,
	"reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "blocks_no_self_block_check" CHECK ("blocks"."blocker_id" <> "blocks"."blocked_id")
);

CREATE TABLE IF NOT EXISTS "connection_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sender_id" uuid NOT NULL,
	"recipient_id" uuid NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"responded_at" timestamp with time zone,
	CONSTRAINT "connection_requests_no_self_check" CHECK ("connection_requests"."sender_id" <> "connection_requests"."recipient_id"),
	CONSTRAINT "connection_requests_status_check" CHECK ("connection_requests"."status" IN ('pending', 'accepted', 'declined', 'canceled', 'expired')),
	CONSTRAINT "connection_requests_note_len_check" CHECK (char_length("connection_requests"."note") <= 200)
);

CREATE TABLE IF NOT EXISTS "connections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_a_id" uuid NOT NULL,
	"user_b_id" uuid NOT NULL,
	"favorite_by_a" boolean DEFAULT false NOT NULL,
	"favorite_by_b" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "connections_canonical_order_check" CHECK ("connections"."user_a_id" < "connections"."user_b_id")
);

CREATE TABLE IF NOT EXISTS "interests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"label" text NOT NULL,
	"category" text NOT NULL,
	"icon_name" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "interests_slug_unique" UNIQUE("slug")
);

CREATE TABLE IF NOT EXISTS "moderation_actions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"report_id" uuid,
	"target_user_id" uuid NOT NULL,
	"target_photo_id" uuid,
	"target_share_id" uuid,
	"moderator_id" uuid,
	"action_type" text NOT NULL,
	"reason" text NOT NULL,
	"expires_at" timestamp with time zone,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "moderation_actions_type_check" CHECK ("moderation_actions"."action_type" IN ('dismiss_report', 'mark_reviewed', 'request_additional_review', 'warning', 'restrict_account', 'suspend_account', 'disable_account', 'reinstate_account', 'restrict_media', 'restore_media', 'revoke_share')),
	CONSTRAINT "moderation_actions_reason_len_check" CHECK (char_length("moderation_actions"."reason") BETWEEN 1 AND 1000)
);

CREATE TABLE IF NOT EXISTS "photo_assets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_user_id" uuid NOT NULL,
	"media_category" text NOT NULL,
	"status" text DEFAULT 'uploaded' NOT NULL,
	"mime_type" text NOT NULL,
	"byte_size" integer NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"storage_provider" text NOT NULL,
	"storage_key" text NOT NULL,
	"checksum_sha256" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "photo_assets_storage_key_unique" UNIQUE("storage_key"),
	CONSTRAINT "photo_assets_category_v2_check" CHECK ("photo_assets"."media_category" IN ('original_capture', 'photobooth_composition', 'edited_composition', 'exported_image', 'thumbnail', 'avatar', 'profile_banner')),
	CONSTRAINT "photo_assets_status_check" CHECK ("photo_assets"."status" IN ('pending_upload', 'uploaded', 'deleting', 'deleted', 'cleanup_pending')),
	CONSTRAINT "photo_assets_mime_check" CHECK ("photo_assets"."mime_type" IN ('image/webp', 'image/png', 'image/jpeg')),
	CONSTRAINT "photo_assets_size_check" CHECK ("photo_assets"."byte_size" > 0 AND "photo_assets"."byte_size" <= 10485760),
	CONSTRAINT "photo_assets_dimensions_check" CHECK ("photo_assets"."width" >= 16 AND "photo_assets"."width" <= 8192 AND "photo_assets"."height" >= 16 AND "photo_assets"."height" <= 8192),
	CONSTRAINT "photo_assets_storage_provider_check" CHECK ("photo_assets"."storage_provider" IN ('supabase', 'gcs', 'local_private'))
);

CREATE TABLE IF NOT EXISTS "photo_cleanup_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"storage_provider" text NOT NULL,
	"storage_key" text NOT NULL,
	"reason" text NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"last_error" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "photo_cleanup_jobs_reason_check" CHECK ("photo_cleanup_jobs"."reason" IN ('upload_rollback', 'photo_delete', 'account_delete', 'retention_expired')),
	CONSTRAINT "photo_cleanup_jobs_status_check" CHECK ("photo_cleanup_jobs"."status" IN ('pending', 'completed', 'failed'))
);

CREATE TABLE IF NOT EXISTS "photo_consents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"photo_id" uuid NOT NULL,
	"share_id" uuid,
	"consent_type" text NOT NULL,
	"actor_user_id" uuid NOT NULL,
	"intended_recipient_user_id" uuid,
	"decision" text DEFAULT 'pending' NOT NULL,
	"decided_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "photo_consents_type_check" CHECK ("photo_consents"."consent_type" IN ('owner_save', 'dual_save_co_participant', 'owner_share', 'recipient_share_consent', 'co_participant_share_consent')),
	CONSTRAINT "photo_consents_decision_check" CHECK ("photo_consents"."decision" IN ('pending', 'approved', 'declined', 'revoked'))
);

CREATE TABLE IF NOT EXISTS "photo_shares" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"photo_id" uuid NOT NULL,
	"owner_user_id" uuid NOT NULL,
	"recipient_user_id" uuid NOT NULL,
	"requires_dual_consent" boolean DEFAULT false NOT NULL,
	"co_participant_user_id" uuid,
	"status" text DEFAULT 'pending_consent' NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"shared_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"revoked_by_user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "photo_shares_no_self_share_check" CHECK ("photo_shares"."owner_user_id" <> "photo_shares"."recipient_user_id"),
	CONSTRAINT "photo_shares_status_check" CHECK ("photo_shares"."status" IN ('pending_consent', 'active', 'declined', 'revoked', 'removed_by_recipient')),
	CONSTRAINT "photo_shares_note_len_check" CHECK (char_length("photo_shares"."note") <= 200)
);

CREATE TABLE IF NOT EXISTS "photos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_user_id" uuid NOT NULL,
	"session_id" uuid,
	"co_participant_user_id" uuid,
	"capture_mode" text DEFAULT 'solo' NOT NULL,
	"media_category" text DEFAULT 'photobooth_composition' NOT NULL,
	"layout_id" text NOT NULL,
	"title" text DEFAULT '' NOT NULL,
	"caption" text DEFAULT '' NOT NULL,
	"primary_asset_id" uuid NOT NULL,
	"thumbnail_asset_id" uuid,
	"source_asset_ids" uuid[] DEFAULT '{}'::uuid[] NOT NULL,
	"edit_recipe" jsonb,
	"is_favorite" boolean DEFAULT false NOT NULL,
	"collection_name" text DEFAULT 'Unsorted' NOT NULL,
	"idempotency_key" text,
	"deletion_status" text DEFAULT 'active' NOT NULL,
	"moderation_status" text DEFAULT 'active' NOT NULL,
	"moderation_reason" text,
	"moderated_at" timestamp with time zone,
	"moderated_by_user_id" uuid,
	"expires_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "photos_no_self_coparticipant_check" CHECK ("photos"."co_participant_user_id" IS NULL OR "photos"."co_participant_user_id" <> "photos"."owner_user_id"),
	CONSTRAINT "photos_capture_mode_check" CHECK ("photos"."capture_mode" IN ('solo', 'dual', 'upload', 'sample')),
	CONSTRAINT "photos_media_category_check" CHECK ("photos"."media_category" IN ('photobooth_composition', 'edited_composition', 'exported_image')),
	CONSTRAINT "photos_title_len_check" CHECK (char_length("photos"."title") <= 120),
	CONSTRAINT "photos_caption_len_check" CHECK (char_length("photos"."caption") <= 240),
	CONSTRAINT "photos_collection_len_check" CHECK (char_length("photos"."collection_name") BETWEEN 1 AND 60),
	CONSTRAINT "photos_deletion_status_check" CHECK ("photos"."deletion_status" IN ('active', 'deleting', 'deleted', 'cleanup_pending')),
	CONSTRAINT "photos_moderation_status_check" CHECK ("photos"."moderation_status" IN ('active', 'restricted'))
);

CREATE TABLE IF NOT EXISTS "privacy_preferences" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"profile_visibility" text DEFAULT 'eligible_discovery' NOT NULL,
	"show_online_status" text DEFAULT 'connections_only' NOT NULL,
	"allow_session_invites_from" text DEFAULT 'connections_only' NOT NULL,
	"default_camera_resolution" text DEFAULT '720p' NOT NULL,
	"default_mic_muted" boolean DEFAULT true NOT NULL,
	"require_save_approval" boolean DEFAULT true NOT NULL,
	"photo_retention_days" integer,
	"show_read_receipts" boolean DEFAULT true NOT NULL,
	"show_typing_indicators" boolean DEFAULT true NOT NULL,
	"allow_message_requests" text DEFAULT 'everyone_eligible' NOT NULL,
	"message_notifications_enabled" boolean DEFAULT true NOT NULL,
	"hide_message_previews" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "privacy_profile_visibility_check" CHECK ("privacy_preferences"."profile_visibility" IN ('eligible_discovery', 'connections_only', 'hidden')),
	CONSTRAINT "privacy_online_status_check" CHECK ("privacy_preferences"."show_online_status" IN ('everyone_eligible', 'connections_only', 'nobody')),
	CONSTRAINT "privacy_session_invites_check" CHECK ("privacy_preferences"."allow_session_invites_from" IN ('connections_only', 'compatible_matches')),
	CONSTRAINT "privacy_camera_resolution_check" CHECK ("privacy_preferences"."default_camera_resolution" IN ('480p', '720p', '1080p')),
	CONSTRAINT "privacy_photo_retention_check" CHECK ("privacy_preferences"."photo_retention_days" IS NULL OR "privacy_preferences"."photo_retention_days" IN (30, 90, 365)),
	CONSTRAINT "privacy_message_requests_check" CHECK ("privacy_preferences"."allow_message_requests" IN ('everyone_eligible', 'connections_only'))
);

CREATE TABLE IF NOT EXISTS "profiles" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"username" text NOT NULL,
	"display_name" text NOT NULL,
	"bio" text DEFAULT '' NOT NULL,
	"avatar_url" text,
	"preferred_booth_modes" text[] DEFAULT '{}'::text[] NOT NULL,
	"connection_intent" text DEFAULT 'creative_hangout' NOT NULL,
	"availability_status" text DEFAULT 'online' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profiles_username_unique" UNIQUE("username"),
	CONSTRAINT "profiles_username_format_check" CHECK ("profiles"."username" ~ '^[a-z0-9_]{3,24}$'),
	CONSTRAINT "profiles_display_name_len_check" CHECK (char_length("profiles"."display_name") BETWEEN 1 AND 50),
	CONSTRAINT "profiles_bio_len_check" CHECK (char_length("profiles"."bio") <= 280),
	CONSTRAINT "profiles_availability_check" CHECK ("profiles"."availability_status" IN ('online', 'in_booth', 'away', 'offline')),
	CONSTRAINT "profiles_connection_intent_check" CHECK ("profiles"."connection_intent" IN ('creative_hangout', 'make_friends', 'photo_buddies', 'shared_hobbies'))
);

CREATE TABLE IF NOT EXISTS "reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reporter_id" uuid NOT NULL,
	"reported_user_id" uuid NOT NULL,
	"target_type" text DEFAULT 'profile' NOT NULL,
	"category" text NOT NULL,
	"details" text DEFAULT '' NOT NULL,
	"session_id" uuid,
	"photo_id" uuid,
	"share_id" uuid,
	"status" text DEFAULT 'open' NOT NULL,
	"resolution_notes" text DEFAULT '' NOT NULL,
	"reviewed_by_user_id" uuid,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reports_no_self_report_check" CHECK ("reports"."reporter_id" <> "reports"."reported_user_id"),
	CONSTRAINT "reports_target_type_check" CHECK ("reports"."target_type" IN ('profile', 'connection', 'session', 'shared_media', 'privacy_violation', 'other')),
	CONSTRAINT "reports_category_v2_check" CHECK ("reports"."category" IN ('harassment', 'inappropriate_content', 'underage_concern', 'impersonation', 'spam', 'non_consensual_sharing', 'privacy_violation', 'other')),
	CONSTRAINT "reports_status_v2_check" CHECK ("reports"."status" IN ('open', 'reviewing', 'needs_more_review', 'resolved', 'dismissed')),
	CONSTRAINT "reports_details_len_check" CHECK (char_length("reports"."details") <= 1000),
	CONSTRAINT "reports_resolution_notes_len_check" CHECK (char_length("reports"."resolution_notes") <= 1000)
);

CREATE TABLE IF NOT EXISTS "safety_audit_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_type" text NOT NULL,
	"actor_user_id" uuid,
	"target_user_id" uuid,
	"session_id" uuid,
	"photo_id" uuid,
	"report_id" uuid,
	"outcome" text DEFAULT 'completed' NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "safety_audit_events_outcome_check" CHECK ("safety_audit_events"."outcome" IN ('allowed', 'denied', 'completed'))
);

CREATE TABLE IF NOT EXISTS "session_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"actor_user_id" uuid,
	"event_type" text NOT NULL,
	"from_status" text,
	"to_status" text,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "session_invitations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"sender_id" uuid NOT NULL,
	"recipient_id" uuid NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"responded_at" timestamp with time zone,
	CONSTRAINT "session_invitations_session_id_unique" UNIQUE("session_id"),
	CONSTRAINT "session_invitations_no_self_check" CHECK ("session_invitations"."sender_id" <> "session_invitations"."recipient_id"),
	CONSTRAINT "session_invitations_status_check" CHECK ("session_invitations"."status" IN ('pending', 'accepted', 'rejected', 'canceled', 'expired')),
	CONSTRAINT "session_invitations_note_len_check" CHECK (char_length("session_invitations"."note") <= 160)
);

CREATE TABLE IF NOT EXISTS "session_participants" (
	"session_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"role" text NOT NULL,
	"join_status" text DEFAULT 'invited' NOT NULL,
	"media_consent_granted" boolean DEFAULT false NOT NULL,
	"camera_enabled" boolean DEFAULT false NOT NULL,
	"mic_enabled" boolean DEFAULT false NOT NULL,
	"ready_for_transport" boolean DEFAULT false NOT NULL,
	"joined_at" timestamp with time zone,
	"left_at" timestamp with time zone,
	"last_heartbeat_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "session_participants_session_id_user_id_pk" PRIMARY KEY("session_id","user_id"),
	CONSTRAINT "session_participants_role_check" CHECK ("session_participants"."role" IN ('initiator', 'invitee')),
	CONSTRAINT "session_participants_join_status_check" CHECK ("session_participants"."join_status" IN ('invited', 'joined', 'reconnecting', 'left')),
	CONSTRAINT "session_participants_media_consent_check" CHECK (("session_participants"."camera_enabled" = false AND "session_participants"."mic_enabled" = false) OR "session_participants"."media_consent_granted" = true)
);

CREATE TABLE IF NOT EXISTS "sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"initiator_id" uuid NOT NULL,
	"invitee_id" uuid NOT NULL,
	"pair_key" text NOT NULL,
	"status" text DEFAULT 'invitation_pending' NOT NULL,
	"end_reason" text,
	"invitation_expires_at" timestamp with time zone NOT NULL,
	"session_expires_at" timestamp with time zone NOT NULL,
	"started_at" timestamp with time zone,
	"connected_at" timestamp with time zone,
	"ended_at" timestamp with time zone,
	"virtual_studio_state" jsonb,
	"virtual_studio_revision" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sessions_no_self_check" CHECK ("sessions"."initiator_id" <> "sessions"."invitee_id"),
	CONSTRAINT "sessions_status_check" CHECK ("sessions"."status" IN ('invitation_pending', 'invitation_accepted', 'ready', 'connecting', 'connected', 'reconnecting', 'ended', 'failed', 'expired'))
);

ALTER TABLE "sessions" ADD COLUMN IF NOT EXISTS "virtual_studio_state" jsonb;
ALTER TABLE "sessions" ADD COLUMN IF NOT EXISTS "virtual_studio_revision" integer DEFAULT 0 NOT NULL;

CREATE TABLE IF NOT EXISTS "studio_presets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"environment_id" text NOT NULL,
	"layout_id" text DEFAULT 'classic_vertical_strip' NOT NULL,
	"config" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "studio_presets_name_len_check" CHECK (char_length("studio_presets"."name") BETWEEN 1 AND 60),
	CONSTRAINT "studio_presets_environment_check" CHECK ("studio_presets"."environment_id" IN ('neon_studio', 'cozy_room', 'dreamy_pastel', 'vintage_film_room', 'minimal_white_studio', 'sunset_lounge', 'arcade_night', 'seasonal_studio')),
	CONSTRAINT "studio_presets_layout_check" CHECK ("studio_presets"."layout_id" IN ('classic_vertical_strip', 'two_photo_horizontal', 'three_photo_vertical', 'four_photo_grid', 'four_photo_vertical_strip', 'asymmetric_editorial', 'two_column_collage', 'premium_six_story'))
);

CREATE TABLE IF NOT EXISTS "user_interests" (
	"user_id" uuid NOT NULL,
	"interest_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_interests_user_id_interest_id_pk" PRIMARY KEY("user_id","interest_id")
);

CREATE TABLE IF NOT EXISTS "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"auth_uid" text NOT NULL,
	"email" text NOT NULL,
	"date_of_birth" date,
	"age_verified_18_plus" boolean DEFAULT false NOT NULL,
	"age_verification_status" text DEFAULT 'unverified' NOT NULL,
	"onboarding_completed" boolean DEFAULT false NOT NULL,
	"account_status" text DEFAULT 'active' NOT NULL,
	"restriction_reason" text,
	"restriction_expires_at" timestamp with time zone,
	"warning_count" integer DEFAULT 0 NOT NULL,
	"role" text DEFAULT 'member' NOT NULL,
	"last_active_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_auth_uid_unique" UNIQUE("auth_uid"),
	CONSTRAINT "users_age_verification_status_check" CHECK ("users"."age_verification_status" IN ('unverified', 'verified_18_plus', 'underage_blocked')),
	CONSTRAINT "users_account_status_v2_check" CHECK ("users"."account_status" IN ('active', 'restricted', 'suspended', 'disabled', 'deleted')),
	CONSTRAINT "users_warning_count_check" CHECK ("users"."warning_count" >= 0),
	CONSTRAINT "users_role_check" CHECK ("users"."role" IN ('member', 'moderator', 'admin'))
);

DO $$ BEGIN ALTER TABLE "blocks" ADD CONSTRAINT "blocks_blocker_id_users_id_fk" FOREIGN KEY ("blocker_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "blocks" ADD CONSTRAINT "blocks_blocked_id_users_id_fk" FOREIGN KEY ("blocked_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "connection_requests" ADD CONSTRAINT "connection_requests_sender_id_users_id_fk" FOREIGN KEY ("sender_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "connection_requests" ADD CONSTRAINT "connection_requests_recipient_id_users_id_fk" FOREIGN KEY ("recipient_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "connections" ADD CONSTRAINT "connections_user_a_id_users_id_fk" FOREIGN KEY ("user_a_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "connections" ADD CONSTRAINT "connections_user_b_id_users_id_fk" FOREIGN KEY ("user_b_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "moderation_actions" ADD CONSTRAINT "moderation_actions_report_id_reports_id_fk" FOREIGN KEY ("report_id") REFERENCES "public"."reports"("id") ON DELETE set null ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "moderation_actions" ADD CONSTRAINT "moderation_actions_target_user_id_users_id_fk" FOREIGN KEY ("target_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "moderation_actions" ADD CONSTRAINT "moderation_actions_target_photo_id_photos_id_fk" FOREIGN KEY ("target_photo_id") REFERENCES "public"."photos"("id") ON DELETE set null ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "moderation_actions" ADD CONSTRAINT "moderation_actions_target_share_id_photo_shares_id_fk" FOREIGN KEY ("target_share_id") REFERENCES "public"."photo_shares"("id") ON DELETE set null ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "moderation_actions" ADD CONSTRAINT "moderation_actions_moderator_id_users_id_fk" FOREIGN KEY ("moderator_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "photo_assets" ADD CONSTRAINT "photo_assets_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "photo_consents" ADD CONSTRAINT "photo_consents_photo_id_photos_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."photos"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "photo_consents" ADD CONSTRAINT "photo_consents_share_id_photo_shares_id_fk" FOREIGN KEY ("share_id") REFERENCES "public"."photo_shares"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "photo_consents" ADD CONSTRAINT "photo_consents_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "photo_consents" ADD CONSTRAINT "photo_consents_intended_recipient_user_id_users_id_fk" FOREIGN KEY ("intended_recipient_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "photo_shares" ADD CONSTRAINT "photo_shares_photo_id_photos_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."photos"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "photo_shares" ADD CONSTRAINT "photo_shares_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "photo_shares" ADD CONSTRAINT "photo_shares_recipient_user_id_users_id_fk" FOREIGN KEY ("recipient_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "photo_shares" ADD CONSTRAINT "photo_shares_co_participant_user_id_users_id_fk" FOREIGN KEY ("co_participant_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "photo_shares" ADD CONSTRAINT "photo_shares_revoked_by_user_id_users_id_fk" FOREIGN KEY ("revoked_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "photos" ADD CONSTRAINT "photos_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "photos" ADD CONSTRAINT "photos_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE set null ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "photos" ADD CONSTRAINT "photos_co_participant_user_id_users_id_fk" FOREIGN KEY ("co_participant_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "photos" ADD CONSTRAINT "photos_primary_asset_id_photo_assets_id_fk" FOREIGN KEY ("primary_asset_id") REFERENCES "public"."photo_assets"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "photos" ADD CONSTRAINT "photos_thumbnail_asset_id_photo_assets_id_fk" FOREIGN KEY ("thumbnail_asset_id") REFERENCES "public"."photo_assets"("id") ON DELETE set null ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "photos" ADD CONSTRAINT "photos_moderated_by_user_id_users_id_fk" FOREIGN KEY ("moderated_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "privacy_preferences" ADD CONSTRAINT "privacy_preferences_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "profiles" ADD CONSTRAINT "profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "reports" ADD CONSTRAINT "reports_reporter_id_users_id_fk" FOREIGN KEY ("reporter_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "reports" ADD CONSTRAINT "reports_reported_user_id_users_id_fk" FOREIGN KEY ("reported_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "reports" ADD CONSTRAINT "reports_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE set null ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "reports" ADD CONSTRAINT "reports_photo_id_photos_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."photos"("id") ON DELETE set null ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "reports" ADD CONSTRAINT "reports_share_id_photo_shares_id_fk" FOREIGN KEY ("share_id") REFERENCES "public"."photo_shares"("id") ON DELETE set null ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "reports" ADD CONSTRAINT "reports_reviewed_by_user_id_users_id_fk" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "safety_audit_events" ADD CONSTRAINT "safety_audit_events_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "safety_audit_events" ADD CONSTRAINT "safety_audit_events_target_user_id_users_id_fk" FOREIGN KEY ("target_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "session_events" ADD CONSTRAINT "session_events_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "session_events" ADD CONSTRAINT "session_events_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "session_invitations" ADD CONSTRAINT "session_invitations_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "session_invitations" ADD CONSTRAINT "session_invitations_sender_id_users_id_fk" FOREIGN KEY ("sender_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "session_invitations" ADD CONSTRAINT "session_invitations_recipient_id_users_id_fk" FOREIGN KEY ("recipient_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "session_participants" ADD CONSTRAINT "session_participants_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "session_participants" ADD CONSTRAINT "session_participants_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "sessions" ADD CONSTRAINT "sessions_initiator_id_users_id_fk" FOREIGN KEY ("initiator_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "sessions" ADD CONSTRAINT "sessions_invitee_id_users_id_fk" FOREIGN KEY ("invitee_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "user_interests" ADD CONSTRAINT "user_interests_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "user_interests" ADD CONSTRAINT "user_interests_interest_id_interests_id_fk" FOREIGN KEY ("interest_id") REFERENCES "public"."interests"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE UNIQUE INDEX IF NOT EXISTS "blocks_pair_unique_idx" ON "blocks" USING btree ("blocker_id","blocked_id");
CREATE INDEX IF NOT EXISTS "blocks_blocker_idx" ON "blocks" USING btree ("blocker_id");
CREATE INDEX IF NOT EXISTS "blocks_blocked_idx" ON "blocks" USING btree ("blocked_id");
CREATE UNIQUE INDEX IF NOT EXISTS "connection_requests_pending_pair_unique_idx" ON "connection_requests" USING btree ("sender_id","recipient_id") WHERE "connection_requests"."status" = 'pending';
CREATE INDEX IF NOT EXISTS "connection_requests_recipient_status_idx" ON "connection_requests" USING btree ("recipient_id","status","created_at");
CREATE INDEX IF NOT EXISTS "connection_requests_sender_status_idx" ON "connection_requests" USING btree ("sender_id","status","created_at");
CREATE INDEX IF NOT EXISTS "connection_requests_expires_idx" ON "connection_requests" USING btree ("status","expires_at");
CREATE UNIQUE INDEX IF NOT EXISTS "connections_canonical_pair_unique_idx" ON "connections" USING btree ("user_a_id","user_b_id");
CREATE INDEX IF NOT EXISTS "connections_user_a_idx" ON "connections" USING btree ("user_a_id");
CREATE INDEX IF NOT EXISTS "connections_user_b_idx" ON "connections" USING btree ("user_b_id");
CREATE INDEX IF NOT EXISTS "interests_category_idx" ON "interests" USING btree ("category","sort_order");
CREATE INDEX IF NOT EXISTS "moderation_actions_report_idx" ON "moderation_actions" USING btree ("report_id","created_at");
CREATE INDEX IF NOT EXISTS "moderation_actions_target_idx" ON "moderation_actions" USING btree ("target_user_id","created_at");
CREATE INDEX IF NOT EXISTS "moderation_actions_moderator_idx" ON "moderation_actions" USING btree ("moderator_id","created_at");
CREATE INDEX IF NOT EXISTS "photo_assets_owner_status_idx" ON "photo_assets" USING btree ("owner_user_id","status","created_at");
CREATE INDEX IF NOT EXISTS "photo_cleanup_jobs_status_idx" ON "photo_cleanup_jobs" USING btree ("status","created_at");
CREATE UNIQUE INDEX IF NOT EXISTS "photo_consents_share_actor_unique_idx" ON "photo_consents" USING btree ("photo_id","share_id","consent_type","actor_user_id") WHERE "photo_consents"."share_id" IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "photo_consents_save_actor_unique_idx" ON "photo_consents" USING btree ("photo_id","consent_type","actor_user_id") WHERE "photo_consents"."share_id" IS NULL;
CREATE INDEX IF NOT EXISTS "photo_consents_actor_decision_idx" ON "photo_consents" USING btree ("actor_user_id","decision","created_at");
CREATE INDEX IF NOT EXISTS "photo_consents_share_idx" ON "photo_consents" USING btree ("share_id");
CREATE UNIQUE INDEX IF NOT EXISTS "photo_shares_active_pair_unique_idx" ON "photo_shares" USING btree ("photo_id","recipient_user_id") WHERE "photo_shares"."status" IN ('pending_consent', 'active');
CREATE INDEX IF NOT EXISTS "photo_shares_recipient_status_idx" ON "photo_shares" USING btree ("recipient_user_id","status","created_at");
CREATE INDEX IF NOT EXISTS "photo_shares_owner_status_idx" ON "photo_shares" USING btree ("owner_user_id","status","created_at");
CREATE INDEX IF NOT EXISTS "photo_shares_coparticipant_status_idx" ON "photo_shares" USING btree ("co_participant_user_id","status","created_at");
CREATE INDEX IF NOT EXISTS "photos_owner_created_idx" ON "photos" USING btree ("owner_user_id","deletion_status","created_at");
CREATE INDEX IF NOT EXISTS "photos_owner_favorite_idx" ON "photos" USING btree ("owner_user_id","is_favorite","created_at");
CREATE INDEX IF NOT EXISTS "photos_owner_collection_idx" ON "photos" USING btree ("owner_user_id","collection_name","created_at");
CREATE INDEX IF NOT EXISTS "photos_session_idx" ON "photos" USING btree ("session_id");
CREATE INDEX IF NOT EXISTS "photos_moderation_status_idx" ON "photos" USING btree ("moderation_status","created_at");
CREATE INDEX IF NOT EXISTS "photos_expires_idx" ON "photos" USING btree ("expires_at") WHERE "photos"."expires_at" IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "photos_owner_idempotency_unique_idx" ON "photos" USING btree ("owner_user_id","idempotency_key") WHERE "photos"."idempotency_key" IS NOT NULL;
CREATE INDEX IF NOT EXISTS "profiles_availability_idx" ON "profiles" USING btree ("availability_status");
CREATE INDEX IF NOT EXISTS "reports_reporter_idx" ON "reports" USING btree ("reporter_id");
CREATE INDEX IF NOT EXISTS "reports_reported_user_idx" ON "reports" USING btree ("reported_user_id","status");
CREATE INDEX IF NOT EXISTS "reports_status_created_idx" ON "reports" USING btree ("status","created_at");
CREATE INDEX IF NOT EXISTS "reports_reporter_target_idx" ON "reports" USING btree ("reporter_id","reported_user_id","status");
CREATE INDEX IF NOT EXISTS "safety_audit_events_type_created_idx" ON "safety_audit_events" USING btree ("event_type","created_at");
CREATE INDEX IF NOT EXISTS "safety_audit_events_actor_created_idx" ON "safety_audit_events" USING btree ("actor_user_id","created_at");
CREATE INDEX IF NOT EXISTS "safety_audit_events_target_created_idx" ON "safety_audit_events" USING btree ("target_user_id","created_at");
CREATE INDEX IF NOT EXISTS "session_events_session_created_idx" ON "session_events" USING btree ("session_id","created_at");
CREATE UNIQUE INDEX IF NOT EXISTS "session_invitations_pending_pair_unique_idx" ON "session_invitations" USING btree ("sender_id","recipient_id") WHERE "session_invitations"."status" = 'pending';
CREATE INDEX IF NOT EXISTS "session_invitations_recipient_status_idx" ON "session_invitations" USING btree ("recipient_id","status","created_at");
CREATE INDEX IF NOT EXISTS "session_invitations_sender_status_idx" ON "session_invitations" USING btree ("sender_id","status","created_at");
CREATE INDEX IF NOT EXISTS "session_invitations_expires_idx" ON "session_invitations" USING btree ("status","expires_at");
CREATE INDEX IF NOT EXISTS "session_participants_user_status_idx" ON "session_participants" USING btree ("user_id","join_status");
CREATE UNIQUE INDEX IF NOT EXISTS "sessions_active_pair_unique_idx" ON "sessions" USING btree ("pair_key") WHERE "sessions"."status" IN ('invitation_pending', 'invitation_accepted', 'ready', 'connecting', 'connected', 'reconnecting');
CREATE INDEX IF NOT EXISTS "sessions_initiator_status_idx" ON "sessions" USING btree ("initiator_id","status","created_at");
CREATE INDEX IF NOT EXISTS "sessions_invitee_status_idx" ON "sessions" USING btree ("invitee_id","status","created_at");
CREATE INDEX IF NOT EXISTS "sessions_status_inv_exp_idx" ON "sessions" USING btree ("status","invitation_expires_at");
CREATE INDEX IF NOT EXISTS "sessions_status_exp_idx" ON "sessions" USING btree ("status","session_expires_at");
CREATE INDEX IF NOT EXISTS "user_interests_interest_user_idx" ON "user_interests" USING btree ("interest_id","user_id");
CREATE INDEX IF NOT EXISTS "users_age_status_idx" ON "users" USING btree ("age_verification_status","account_status");

-- Idempotent Phase 11 & 12 upgrades for existing databases
ALTER TABLE "privacy_preferences" ADD COLUMN IF NOT EXISTS "show_read_receipts" boolean DEFAULT true NOT NULL;
ALTER TABLE "privacy_preferences" ADD COLUMN IF NOT EXISTS "show_typing_indicators" boolean DEFAULT true NOT NULL;
ALTER TABLE "privacy_preferences" ADD COLUMN IF NOT EXISTS "allow_message_requests" text DEFAULT 'everyone_eligible' NOT NULL;
ALTER TABLE "privacy_preferences" ADD COLUMN IF NOT EXISTS "message_notifications_enabled" boolean DEFAULT true NOT NULL;
ALTER TABLE "privacy_preferences" ADD COLUMN IF NOT EXISTS "hide_message_previews" boolean DEFAULT false NOT NULL;
DO $$ BEGIN ALTER TABLE "privacy_preferences" ADD CONSTRAINT "privacy_message_requests_check" CHECK ("allow_message_requests" IN ('everyone_eligible', 'connections_only')); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
ALTER TABLE "photo_assets" DROP CONSTRAINT IF EXISTS "photo_assets_category_check";
DO $$ BEGIN ALTER TABLE "photo_assets" ADD CONSTRAINT "photo_assets_category_v2_check" CHECK ("media_category" IN ('original_capture', 'photobooth_composition', 'edited_composition', 'exported_image', 'thumbnail', 'avatar', 'profile_banner')); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Phase 11: Messaging tables
CREATE TABLE IF NOT EXISTS "conversations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_a_id" uuid NOT NULL,
	"user_b_id" uuid NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"theme" text DEFAULT 'warm_studio' NOT NULL,
	"last_message_id" uuid,
	"last_message_at" timestamp with time zone,
	"last_message_preview" text DEFAULT '' NOT NULL,
	"last_message_type" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "conversations_canonical_order_check" CHECK ("conversations"."user_a_id" < "conversations"."user_b_id"),
	CONSTRAINT "conversations_status_check" CHECK ("conversations"."status" IN ('active', 'pending_request', 'archived')),
	CONSTRAINT "conversations_theme_check" CHECK ("conversations"."theme" IN ('warm_studio', 'darkroom', 'lavender', 'midnight', 'soft_peach', 'minimal'))
);

CREATE TABLE IF NOT EXISTS "conversation_participants" (
	"conversation_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_read_message_id" uuid,
	"last_read_at" timestamp with time zone,
	"unread_count" integer DEFAULT 0 NOT NULL,
	"marked_unread" boolean DEFAULT false NOT NULL,
	"is_pinned" boolean DEFAULT false NOT NULL,
	"is_muted" boolean DEFAULT false NOT NULL,
	"is_archived" boolean DEFAULT false NOT NULL,
	"hidden_before_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "conversation_participants_conversation_id_user_id_pk" PRIMARY KEY("conversation_id","user_id"),
	CONSTRAINT "conversation_participants_unread_check" CHECK ("conversation_participants"."unread_count" >= 0)
);

CREATE TABLE IF NOT EXISTS "message_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sender_id" uuid NOT NULL,
	"recipient_id" uuid NOT NULL,
	"conversation_id" uuid,
	"initial_message" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"responded_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "message_requests_no_self_check" CHECK ("message_requests"."sender_id" <> "message_requests"."recipient_id"),
	CONSTRAINT "message_requests_status_check" CHECK ("message_requests"."status" IN ('pending', 'accepted', 'declined', 'canceled', 'expired')),
	CONSTRAINT "message_requests_body_len_check" CHECK (char_length("message_requests"."initial_message") BETWEEN 1 AND 500)
);

CREATE TABLE IF NOT EXISTS "messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"conversation_id" uuid NOT NULL,
	"sender_id" uuid,
	"message_type" text DEFAULT 'text' NOT NULL,
	"body" text DEFAULT '' NOT NULL,
	"reply_to_message_id" uuid,
	"idempotency_key" text,
	"edited_at" timestamp with time zone,
	"deleted_for_everyone_at" timestamp with time zone,
	"deleted_by_user_id" uuid,
	"hidden_for_user_ids" uuid[] DEFAULT '{}'::uuid[] NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "messages_type_check" CHECK ("messages"."message_type" IN ('text', 'photo', 'system')),
	CONSTRAINT "messages_body_len_check" CHECK (char_length("messages"."body") <= 2000)
);

CREATE TABLE IF NOT EXISTS "message_reactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"message_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"emoji" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "message_reactions_emoji_check" CHECK ("message_reactions"."emoji" IN ('❤️', '😂', '😮', '😢', '🔥', '👍', '👎'))
);

CREATE TABLE IF NOT EXISTS "message_attachments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"message_id" uuid NOT NULL,
	"photo_id" uuid,
	"asset_id" uuid NOT NULL,
	"thumbnail_asset_id" uuid,
	"owner_user_id" uuid NOT NULL,
	"photo_share_id" uuid,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "message_attachments_status_check" CHECK ("message_attachments"."status" IN ('active', 'revoked', 'deleted'))
);

-- Phase 12: Profile Customization 2.0 tables
CREATE TABLE IF NOT EXISTS "profile_customizations" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"theme_id" text DEFAULT 'warm_studio' NOT NULL,
	"layout_id" text DEFAULT 'classic' NOT NULL,
	"intro_style" text DEFAULT 'minimal' NOT NULL,
	"intro_accent" text DEFAULT 'none' NOT NULL,
	"banner_type" text DEFAULT 'none' NOT NULL,
	"banner_preset_id" text,
	"banner_asset_id" uuid,
	"banner_position_x" integer DEFAULT 50 NOT NULL,
	"banner_position_y" integer DEFAULT 50 NOT NULL,
	"banner_zoom" integer DEFAULT 100 NOT NULL,
	"show_badges" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profile_customizations_theme_check" CHECK ("profile_customizations"."theme_id" IN ('warm_studio', 'darkroom', 'lavender_dream', 'soft_peach', 'midnight', 'minimal_editorial', 'vintage_film', 'pastel_scrapbook')),
	CONSTRAINT "profile_customizations_layout_check" CHECK ("profile_customizations"."layout_id" IN ('classic', 'editorial', 'scrapbook', 'gallery', 'creator')),
	CONSTRAINT "profile_customizations_intro_style_check" CHECK ("profile_customizations"."intro_style" IN ('minimal', 'editorial', 'polaroid', 'studio_card')),
	CONSTRAINT "profile_customizations_intro_accent_check" CHECK ("profile_customizations"."intro_accent" IN ('none', 'film_sprockets', 'studio_frame', 'spark_rule', 'corner_marks')),
	CONSTRAINT "profile_customizations_banner_type_check" CHECK ("profile_customizations"."banner_type" IN ('none', 'preset', 'custom')),
	CONSTRAINT "profile_customizations_banner_pos_check" CHECK ("profile_customizations"."banner_position_x" BETWEEN 0 AND 100 AND "profile_customizations"."banner_position_y" BETWEEN 0 AND 100 AND "profile_customizations"."banner_zoom" BETWEEN 100 AND 250)
);

CREATE TABLE IF NOT EXISTS "profile_widgets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"widget_type" text NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"visibility" text DEFAULT 'everyone' NOT NULL,
	"appearance" text DEFAULT 'default' NOT NULL,
	"config" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profile_widgets_type_check" CHECK ("profile_widgets"."widget_type" IN ('about_me', 'featured_photos', 'featured_albums', 'interests', 'favorite_memories', 'profile_stats', 'achievement_badges', 'custom_text')),
	CONSTRAINT "profile_widgets_visibility_check" CHECK ("profile_widgets"."visibility" IN ('everyone', 'connections_only', 'only_me')),
	CONSTRAINT "profile_widgets_appearance_check" CHECK ("profile_widgets"."appearance" IN ('default', 'elevated', 'outline', 'soft')),
	CONSTRAINT "profile_widgets_sort_order_check" CHECK ("profile_widgets"."sort_order" BETWEEN 0 AND 50)
);

CREATE TABLE IF NOT EXISTS "profile_featured_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"item_type" text NOT NULL,
	"photo_id" uuid,
	"album_name" text,
	"audience" text DEFAULT 'connections_only' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profile_featured_items_type_check" CHECK ("profile_featured_items"."item_type" IN ('photo', 'album')),
	CONSTRAINT "profile_featured_items_audience_check" CHECK ("profile_featured_items"."audience" IN ('connections_only', 'eligible_discovery')),
	CONSTRAINT "profile_featured_items_target_check" CHECK (("profile_featured_items"."item_type" = 'photo' AND "profile_featured_items"."photo_id" IS NOT NULL) OR ("profile_featured_items"."item_type" = 'album' AND "profile_featured_items"."album_name" IS NOT NULL AND char_length("profile_featured_items"."album_name") BETWEEN 1 AND 60))
);

CREATE TABLE IF NOT EXISTS "profile_decorations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"decoration_id" text NOT NULL,
	"placement" text DEFAULT 'banner' NOT NULL,
	"pos_x" integer DEFAULT 50 NOT NULL,
	"pos_y" integer DEFAULT 50 NOT NULL,
	"scale" integer DEFAULT 100 NOT NULL,
	"rotation" integer DEFAULT 0 NOT NULL,
	"z_index" integer DEFAULT 2 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profile_decorations_id_check" CHECK ("profile_decorations"."decoration_id" IN ('film_roll', 'instant_frame', 'shutter_mark', 'tape_strip', 'heart_stamp', 'vintage_ticket', 'flower_doodle', 'date_badge', 'corner_bracket', 'prism_arc', 'spark_glint', 'twinkle_halo')),
	CONSTRAINT "profile_decorations_placement_check" CHECK ("profile_decorations"."placement" IN ('banner', 'header')),
	CONSTRAINT "profile_decorations_bounds_check" CHECK ("profile_decorations"."pos_x" BETWEEN 0 AND 100 AND "profile_decorations"."pos_y" BETWEEN 0 AND 100 AND "profile_decorations"."scale" BETWEEN 50 AND 200 AND "profile_decorations"."rotation" BETWEEN -45 AND 45 AND "profile_decorations"."z_index" BETWEEN 1 AND 10)
);

-- Foreign keys for Phase 11 & 12 tables
DO $$ BEGIN ALTER TABLE "conversations" ADD CONSTRAINT "conversations_user_a_id_users_id_fk" FOREIGN KEY ("user_a_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "conversations" ADD CONSTRAINT "conversations_user_b_id_users_id_fk" FOREIGN KEY ("user_b_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "conversation_participants" ADD CONSTRAINT "conversation_participants_conversation_id_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."conversations"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "conversation_participants" ADD CONSTRAINT "conversation_participants_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "message_requests" ADD CONSTRAINT "message_requests_sender_id_users_id_fk" FOREIGN KEY ("sender_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "message_requests" ADD CONSTRAINT "message_requests_recipient_id_users_id_fk" FOREIGN KEY ("recipient_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "message_requests" ADD CONSTRAINT "message_requests_conversation_id_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."conversations"("id") ON DELETE set null ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "messages" ADD CONSTRAINT "messages_conversation_id_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."conversations"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "messages" ADD CONSTRAINT "messages_sender_id_users_id_fk" FOREIGN KEY ("sender_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "messages" ADD CONSTRAINT "messages_deleted_by_user_id_users_id_fk" FOREIGN KEY ("deleted_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "message_reactions" ADD CONSTRAINT "message_reactions_message_id_messages_id_fk" FOREIGN KEY ("message_id") REFERENCES "public"."messages"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "message_reactions" ADD CONSTRAINT "message_reactions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "message_attachments" ADD CONSTRAINT "message_attachments_message_id_messages_id_fk" FOREIGN KEY ("message_id") REFERENCES "public"."messages"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "message_attachments" ADD CONSTRAINT "message_attachments_photo_id_photos_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."photos"("id") ON DELETE set null ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "message_attachments" ADD CONSTRAINT "message_attachments_asset_id_photo_assets_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."photo_assets"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "message_attachments" ADD CONSTRAINT "message_attachments_thumbnail_asset_id_photo_assets_id_fk" FOREIGN KEY ("thumbnail_asset_id") REFERENCES "public"."photo_assets"("id") ON DELETE set null ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "message_attachments" ADD CONSTRAINT "message_attachments_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "message_attachments" ADD CONSTRAINT "message_attachments_photo_share_id_photo_shares_id_fk" FOREIGN KEY ("photo_share_id") REFERENCES "public"."photo_shares"("id") ON DELETE set null ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "profile_customizations" ADD CONSTRAINT "profile_customizations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "profile_customizations" ADD CONSTRAINT "profile_customizations_banner_asset_id_photo_assets_id_fk" FOREIGN KEY ("banner_asset_id") REFERENCES "public"."photo_assets"("id") ON DELETE set null ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "profile_widgets" ADD CONSTRAINT "profile_widgets_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "profile_featured_items" ADD CONSTRAINT "profile_featured_items_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "profile_featured_items" ADD CONSTRAINT "profile_featured_items_photo_id_photos_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."photos"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "profile_decorations" ADD CONSTRAINT "profile_decorations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Indexes for Phase 11 & 12 tables
CREATE UNIQUE INDEX IF NOT EXISTS "conversations_canonical_pair_unique_idx" ON "conversations" USING btree ("user_a_id","user_b_id");
CREATE INDEX IF NOT EXISTS "conversations_user_a_last_idx" ON "conversations" USING btree ("user_a_id","last_message_at");
CREATE INDEX IF NOT EXISTS "conversations_user_b_last_idx" ON "conversations" USING btree ("user_b_id","last_message_at");
CREATE INDEX IF NOT EXISTS "conversation_participants_user_idx" ON "conversation_participants" USING btree ("user_id","is_archived","is_pinned");
CREATE UNIQUE INDEX IF NOT EXISTS "message_requests_pending_pair_unique_idx" ON "message_requests" USING btree ("sender_id","recipient_id") WHERE "message_requests"."status" = 'pending';
CREATE INDEX IF NOT EXISTS "message_requests_recipient_status_idx" ON "message_requests" USING btree ("recipient_id","status","created_at");
CREATE INDEX IF NOT EXISTS "message_requests_sender_status_idx" ON "message_requests" USING btree ("sender_id","status","created_at");
CREATE INDEX IF NOT EXISTS "messages_conversation_created_idx" ON "messages" USING btree ("conversation_id","created_at","id");
CREATE INDEX IF NOT EXISTS "messages_sender_created_idx" ON "messages" USING btree ("sender_id","created_at");
CREATE UNIQUE INDEX IF NOT EXISTS "messages_idempotency_unique_idx" ON "messages" USING btree ("conversation_id","sender_id","idempotency_key") WHERE "messages"."idempotency_key" IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "message_reactions_msg_user_unique_idx" ON "message_reactions" USING btree ("message_id","user_id");
CREATE INDEX IF NOT EXISTS "message_reactions_message_idx" ON "message_reactions" USING btree ("message_id");
CREATE INDEX IF NOT EXISTS "message_attachments_message_idx" ON "message_attachments" USING btree ("message_id");
CREATE INDEX IF NOT EXISTS "message_attachments_asset_idx" ON "message_attachments" USING btree ("asset_id","status");
CREATE INDEX IF NOT EXISTS "message_attachments_photo_idx" ON "message_attachments" USING btree ("photo_id","status");
CREATE INDEX IF NOT EXISTS "profile_customizations_banner_asset_idx" ON "profile_customizations" USING btree ("banner_asset_id");
CREATE INDEX IF NOT EXISTS "profile_widgets_user_order_idx" ON "profile_widgets" USING btree ("user_id","sort_order");
CREATE INDEX IF NOT EXISTS "profile_featured_items_user_order_idx" ON "profile_featured_items" USING btree ("user_id","sort_order");
CREATE INDEX IF NOT EXISTS "profile_featured_items_photo_idx" ON "profile_featured_items" USING btree ("photo_id");
CREATE INDEX IF NOT EXISTS "profile_decorations_user_idx" ON "profile_decorations" USING btree ("user_id");
DO $$ BEGIN ALTER TABLE "studio_presets" ADD CONSTRAINT "studio_presets_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE INDEX IF NOT EXISTS "studio_presets_user_updated_idx" ON "studio_presets" USING btree ("user_id","updated_at");

-- Phase 14: Activity & Social Feed columns & tables
ALTER TABLE "privacy_preferences" ADD COLUMN IF NOT EXISTS "show_activity_in_feed" boolean DEFAULT true NOT NULL;
ALTER TABLE "privacy_preferences" ADD COLUMN IF NOT EXISTS "activity_notifications_enabled" boolean DEFAULT true NOT NULL;

ALTER TABLE "reports" ADD COLUMN IF NOT EXISTS "post_id" uuid;
ALTER TABLE "reports" ADD COLUMN IF NOT EXISTS "comment_id" uuid;
ALTER TABLE "reports" DROP CONSTRAINT IF EXISTS "reports_target_type_v2_check";
DO $$ BEGIN ALTER TABLE "reports" ADD CONSTRAINT "reports_target_type_v3_check" CHECK ("reports"."target_type" IN ('profile', 'connection', 'session', 'shared_media', 'message', 'feed_post', 'post_comment', 'privacy_violation', 'other')); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE "moderation_actions" ADD COLUMN IF NOT EXISTS "target_post_id" uuid;
ALTER TABLE "moderation_actions" ADD COLUMN IF NOT EXISTS "target_comment_id" uuid;
ALTER TABLE "moderation_actions" DROP CONSTRAINT IF EXISTS "moderation_actions_type_check";
DO $$ BEGIN ALTER TABLE "moderation_actions" ADD CONSTRAINT "moderation_actions_type_v2_check" CHECK ("moderation_actions"."action_type" IN ('dismiss_report', 'mark_reviewed', 'request_additional_review', 'warning', 'restrict_account', 'suspend_account', 'disable_account', 'reinstate_account', 'restrict_media', 'restore_media', 'revoke_share', 'restrict_post', 'restore_post', 'restrict_comment', 'restore_comment')); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "feed_posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"author_user_id" uuid NOT NULL,
	"photo_id" uuid NOT NULL,
	"primary_asset_id" uuid NOT NULL,
	"thumbnail_asset_id" uuid,
	"caption" text DEFAULT '' NOT NULL,
	"audience" text DEFAULT 'connections_only' NOT NULL,
	"layout_id" text DEFAULT 'classic_vertical_strip' NOT NULL,
	"capture_mode" text DEFAULT 'solo' NOT NULL,
	"studio_environment_id" text,
	"moderation_status" text DEFAULT 'active' NOT NULL,
	"moderation_reason" text,
	"like_count" integer DEFAULT 0 NOT NULL,
	"comment_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "feed_posts_audience_check" CHECK ("feed_posts"."audience" IN ('connections_only', 'everyone', 'only_me')),
	CONSTRAINT "feed_posts_capture_mode_check" CHECK ("feed_posts"."capture_mode" IN ('solo', 'dual')),
	CONSTRAINT "feed_posts_moderation_status_check" CHECK ("feed_posts"."moderation_status" IN ('active', 'restricted')),
	CONSTRAINT "feed_posts_caption_len_check" CHECK (char_length("feed_posts"."caption") <= 500),
	CONSTRAINT "feed_posts_counts_nonneg_check" CHECK ("feed_posts"."like_count" >= 0 AND "feed_posts"."comment_count" >= 0)
);

CREATE TABLE IF NOT EXISTS "post_reactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"post_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"reaction_type" text DEFAULT 'like' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "post_reactions_type_check" CHECK ("post_reactions"."reaction_type" IN ('like'))
);

CREATE TABLE IF NOT EXISTS "post_comments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"post_id" uuid NOT NULL,
	"author_user_id" uuid NOT NULL,
	"parent_comment_id" uuid,
	"body_text" text NOT NULL,
	"moderation_status" text DEFAULT 'active' NOT NULL,
	"moderation_reason" text,
	"edited_at" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "post_comments_body_len_check" CHECK (char_length("post_comments"."body_text") BETWEEN 1 AND 500),
	CONSTRAINT "post_comments_moderation_status_check" CHECK ("post_comments"."moderation_status" IN ('active', 'restricted'))
);

CREATE TABLE IF NOT EXISTS "feed_activity_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_user_id" uuid NOT NULL,
	"event_type" text NOT NULL,
	"audience" text DEFAULT 'connections_only' NOT NULL,
	"post_id" uuid,
	"summary_text" text NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "feed_activity_events_type_check" CHECK ("feed_activity_events"."event_type" IN ('post_published', 'album_shared', 'profile_updated')),
	CONSTRAINT "feed_activity_events_audience_check" CHECK ("feed_activity_events"."audience" IN ('connections_only', 'everyone')),
	CONSTRAINT "feed_activity_events_summary_len_check" CHECK (char_length("feed_activity_events"."summary_text") BETWEEN 1 AND 200)
);

CREATE TABLE IF NOT EXISTS "feed_notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"recipient_user_id" uuid NOT NULL,
	"actor_user_id" uuid NOT NULL,
	"notification_type" text NOT NULL,
	"post_id" uuid,
	"comment_id" uuid,
	"activity_event_id" uuid,
	"dedup_key" text NOT NULL,
	"summary_text" text NOT NULL,
	"is_read" boolean DEFAULT false NOT NULL,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "feed_notifications_no_self_check" CHECK ("feed_notifications"."recipient_user_id" <> "feed_notifications"."actor_user_id"),
	CONSTRAINT "feed_notifications_type_check" CHECK ("feed_notifications"."notification_type" IN ('post_liked', 'post_commented', 'comment_replied', 'connection_activity')),
	CONSTRAINT "feed_notifications_summary_len_check" CHECK (char_length("feed_notifications"."summary_text") BETWEEN 1 AND 240)
);

DO $$ BEGIN ALTER TABLE "feed_posts" ADD CONSTRAINT "feed_posts_author_user_id_users_id_fk" FOREIGN KEY ("author_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "feed_posts" ADD CONSTRAINT "feed_posts_photo_id_photos_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."photos"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "feed_posts" ADD CONSTRAINT "feed_posts_primary_asset_id_photo_assets_id_fk" FOREIGN KEY ("primary_asset_id") REFERENCES "public"."photo_assets"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "feed_posts" ADD CONSTRAINT "feed_posts_thumbnail_asset_id_photo_assets_id_fk" FOREIGN KEY ("thumbnail_asset_id") REFERENCES "public"."photo_assets"("id") ON DELETE set null ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "post_reactions" ADD CONSTRAINT "post_reactions_post_id_feed_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."feed_posts"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "post_reactions" ADD CONSTRAINT "post_reactions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "post_comments" ADD CONSTRAINT "post_comments_post_id_feed_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."feed_posts"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "post_comments" ADD CONSTRAINT "post_comments_author_user_id_users_id_fk" FOREIGN KEY ("author_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "feed_activity_events" ADD CONSTRAINT "feed_activity_events_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "feed_activity_events" ADD CONSTRAINT "feed_activity_events_post_id_feed_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."feed_posts"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "feed_notifications" ADD CONSTRAINT "feed_notifications_recipient_user_id_users_id_fk" FOREIGN KEY ("recipient_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "feed_notifications" ADD CONSTRAINT "feed_notifications_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "feed_notifications" ADD CONSTRAINT "feed_notifications_post_id_feed_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."feed_posts"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "feed_notifications" ADD CONSTRAINT "feed_notifications_comment_id_post_comments_id_fk" FOREIGN KEY ("comment_id") REFERENCES "public"."post_comments"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "feed_notifications" ADD CONSTRAINT "feed_notifications_activity_event_id_feed_activity_events_id_fk" FOREIGN KEY ("activity_event_id") REFERENCES "public"."feed_activity_events"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE INDEX IF NOT EXISTS "feed_posts_created_id_idx" ON "feed_posts" USING btree ("created_at","id");
CREATE INDEX IF NOT EXISTS "feed_posts_author_created_idx" ON "feed_posts" USING btree ("author_user_id","created_at");
CREATE INDEX IF NOT EXISTS "feed_posts_photo_idx" ON "feed_posts" USING btree ("photo_id");
CREATE INDEX IF NOT EXISTS "feed_posts_audience_mod_created_idx" ON "feed_posts" USING btree ("audience","moderation_status","created_at");
CREATE UNIQUE INDEX IF NOT EXISTS "post_reactions_post_user_unique_idx" ON "post_reactions" USING btree ("post_id","user_id");
CREATE INDEX IF NOT EXISTS "post_reactions_post_created_idx" ON "post_reactions" USING btree ("post_id","created_at");
CREATE INDEX IF NOT EXISTS "post_reactions_user_created_idx" ON "post_reactions" USING btree ("user_id","created_at");
CREATE INDEX IF NOT EXISTS "post_comments_post_created_id_idx" ON "post_comments" USING btree ("post_id","created_at","id");
CREATE INDEX IF NOT EXISTS "post_comments_author_idx" ON "post_comments" USING btree ("author_user_id","created_at");
CREATE INDEX IF NOT EXISTS "feed_activity_events_actor_created_idx" ON "feed_activity_events" USING btree ("actor_user_id","created_at");
CREATE INDEX IF NOT EXISTS "feed_activity_events_created_id_idx" ON "feed_activity_events" USING btree ("created_at","id");
CREATE UNIQUE INDEX IF NOT EXISTS "feed_notifications_dedup_key_unique_idx" ON "feed_notifications" USING btree ("dedup_key");
CREATE INDEX IF NOT EXISTS "feed_notifications_recipient_read_created_idx" ON "feed_notifications" USING btree ("recipient_user_id","is_read","created_at");
CREATE INDEX IF NOT EXISTS "feed_notifications_actor_idx" ON "feed_notifications" USING btree ("actor_user_id");


