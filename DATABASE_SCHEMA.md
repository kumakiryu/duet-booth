# DuetBooth — Database Architecture & Schema (Phase 0)

**Version:** 1.4.0 + v1.3.2 Cute Photo Frames (36 Live Tables in Cloud SQL PostgreSQL — Zero Destructive Schema Changes)  
**Status:** Phases 2–14 Relational Schema (36 Live Tables) Applied & Verified in Cloud SQL (`ai-studio-fe770920`, `asia-southeast1`) with Zero `BYTEA` Columns, Full FK/CHECK/Partial-Unique Index Integrity, Idempotent 36-Table `bootstrap.sql` Sync, and Zero Leftover Test Rows; `v1.3.1` & `v1.3.2` Preserve All Existing Tables & Columns with Zero Migrations Needed (`boothFrameId` / `boothFilterId` stored as lightweight validated metadata inside `photos.edit_recipe` JSONB); Private Image Binaries Stored Exclusively in Private Object Storage via `MediaStorageAdapter` (Primary Target: Supabase Storage `duet-booth`) — Cloud SQL Remains Sole Relational Database (Phase 15+ NOT Started)  
**Target Engine:** PostgreSQL 16+ (Cloud SQL for PostgreSQL via Drizzle ORM)  
**Deployed in Phases 2–14 (`src/db/schema.ts` — 36 Tables):** `users`, `profiles`, `interests` (24 seeded rows), `user_interests`, `privacy_preferences` (extended in Phase 11 with 5 messaging privacy columns and Phase 14 with `show_activity_in_feed` + `activity_notifications_enabled`), `blocks`, `connection_requests`, `connections`, `sessions` (extended in Phase 13 with `virtual_studio_state` + `virtual_studio_revision`), `session_invitations`, `session_participants`, `session_events`, `photo_assets`, `photos`, `photo_shares`, `photo_consents`, `photo_cleanup_jobs`, `reports` (extended in Phase 11 with `conversation_id`/`message_id` and Phase 14 with `post_id`/`comment_id` + `reports_target_type_v3_check`), `moderation_actions` (extended in Phase 14 with `target_post_id`/`target_comment_id` + `moderation_actions_type_v2_check`), `safety_audit_events`, Phase 11 messaging tables (`conversations`, `conversation_participants`, `message_requests`, `messages`, `message_reactions`, `message_attachments`), Phase 12 profile customization tables (`profile_customizations`, `profile_widgets`, `profile_featured_items`, `profile_decorations`), Phase 13 studio presets (`studio_presets`), and **5 new Phase 14 live tables**: `feed_posts`, `post_reactions`, `post_comments`, `feed_activity_events`, and `feed_notifications`. Layout/filter/frame/sticker/studio registries remain code-defined (`src/lib/photobooth/layouts.ts`, `src/lib/photobooth/booth-filters.ts`, `src/lib/photobooth/booth-frames.ts`, `src/lib/studio/*`, `src/lib/virtual-studio/*`).

---

## 1. Design Principles

1. **Normalized 3NF Relational Core:** Clean separation between private authentication/account data (`users`), public-facing social data (`profiles`), preferences (`privacy_preferences`), social graph (`connections`, `connection_requests`, `blocks`), real-time sessions (`sessions`, `session_participants`), creative artifacts (`photo_sessions`, `photos`, `photo_assets`, `gallery_items`), and safety/moderation (`reports`, `moderation_actions`).
2. **Strict PII & Binary Storage Separation:**
   - Sensitive columns (`email`, `date_of_birth`, `auth_uid`, `account_status`) live exclusively on `users` and are never joined into public discovery projections.
   - `photo_assets` stores **metadata and opaque private object storage keys (`storage_provider`, `storage_key`) only** — actual image binaries live in private object storage via `MediaStorageAdapter`, never inside PostgreSQL `BYTEA` columns.
3. **Immutable Safety Guarantees:** Age cohort (`age_tier`), block pairs, and mutual consent records are enforced at both the query/service layer and PostgreSQL constraint/RLS layer.
4. **Canonical Pair Ordering:** Bidirectional relationships (`connections`) enforce `user_a_id < user_b_id` via `CHECK` constraint + unique index to eliminate duplicate inverse rows.
5. **Privacy-Safe Cascade Deletion:** Deleting a user account atomically removes owned private PII, profiles, preferences, solo photos, and gallery items while revoking active sessions and honoring legal/safety audit retention rules.

---

## 2. Entity-Relationship Overview

```
┌───────────┐ 1:1 ┌────────────┐ 1:1 ┌─────────────────────┐
│   users   ├────►│  profiles  │     │ privacy_preferences │
└─────┬─────┘     └─────┬──────┘     └──────────▲──────────┘
      │ 1:1 ────────────┼───────────────────────┘
      │
      ├── M:N (via user_interests) ──► ┌───────────┐
      │                                │ interests │
      │                                └───────────┘
      ├── 1:N ──► connection_requests ──► (accepted) ──► connections ──► favorites
      │
      ├── 1:N ──► blocks  /  reports  ──► moderation_actions
      │
      └── 1:N ──► session_participants ◄── N:1 ── ┌──────────┐
                                                  │ sessions │
                                                  └────┬─────┘
                                                       │ 1:N
                                                ┌──────▼─────────┐
                                                │ photo_sessions │
                                                └──────┬─────────┘
                                                       │ 1:N
             ┌──────────────┐   N:1   ┌────────┐ 1:N   ▼
             │photo_layouts ◄─────────┤ photos ├──────► photo_assets (private binary)
             │filters       ◄─────────┤        │
             │stickers (ref)│         └───┬────┘
             └──────────────┘             │ 1:N
                                   ┌──────▼────────┐     ┌──────────────────────┐
                                   │ gallery_items ├────►│ gallery_item_shares  │
                                   └───────────────┘     └──────────────────────┘
```

---

## 3. Complete Table Specifications

All primary keys use `UUID` (`gen_random_uuid()`) unless noted as lookup slugs, avoiding enumerable sequential IDs in URLs/APIs. Timestamps use `TIMESTAMPTZ NOT NULL DEFAULT NOW()`.

### 3.1 Identity, Profiles & Interests

#### 1. `users` (Private Account Root — NEVER exposed publicly)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | Internal user UUID. |
| `auth_uid` | `TEXT` | `NOT NULL UNIQUE` | Firebase Auth UID (external identity link). |
| `email` | `TEXT` | `NOT NULL UNIQUE` | Private login email. |
| `date_of_birth` | `DATE` | `NULL` (required to complete onboarding) | Never returned to other users. |
| `age_verified_18_plus` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Server-computed from DOB (`>= 18`); required `TRUE` for discovery, invites, and sessions. |
| `age_verification_status` | `TEXT` | `NOT NULL DEFAULT 'unverified'` `CHECK (age_verification_status IN ('unverified','verified_18_plus','underage_blocked'))` | Blocks underage access server-side. |
| `onboarding_completed` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Guards app routes until completed. |
| `account_status` | `TEXT` | `NOT NULL DEFAULT 'active'` `CHECK (account_status IN ('active','restricted','suspended','deleted'))` | Enforced on every API/WS request. |
| `role` | `TEXT` | `NOT NULL DEFAULT 'member'` `CHECK (role IN ('member','moderator','admin'))` | RBAC for moderation workflows. |
| `last_active_at` | `TIMESTAMPTZ` | `NULL` | Used for privacy-respecting online status. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |

#### 2. `profiles` (Public/Eligible-Facing Social Identity)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `user_id` | `UUID` | `PK, FK -> users(id) ON DELETE CASCADE` | 1:1 with `users`. |
| `username` | `TEXT` | `NOT NULL UNIQUE` `CHECK (username ~ '^[a-z0-9_]{3,24}$')` | Lowercase unique handle. |
| `display_name` | `TEXT` | `NOT NULL` `CHECK (char_length(display_name) BETWEEN 1 AND 50)` | Shown on cards & booth overlays. |
| `bio` | `TEXT` | `NOT NULL DEFAULT ''` `CHECK (char_length(bio) <= 280)` | Personal introduction. |
| `avatar_asset_id` | `UUID` | `NULL, FK -> photo_assets(id) ON DELETE SET NULL` | User-uploaded cropped avatar. |
| `preferred_booth_modes` | `TEXT[]` | `NOT NULL DEFAULT '{}'` | e.g., `{'four_strip','polaroid','collage'}`. |
| `connection_intent` | `TEXT` | `NOT NULL DEFAULT 'creative_hangout'` | e.g., `'creative_hangout'`, `'make_friends'`, `'photo_buddies'`. |
| `availability_status` | `TEXT` | `NOT NULL DEFAULT 'online'` `CHECK (availability_status IN ('online','in_booth','away','offline'))` | Respects `privacy_preferences`. |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |

#### 3. `interests` (Curated Interest Catalog)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | |
| `slug` | `TEXT` | `NOT NULL UNIQUE` | e.g., `analog-film`, `indie-rock`. |
| `label` | `TEXT` | `NOT NULL` | Display label. |
| `category` | `TEXT` | `NOT NULL` | e.g., `Photography`, `Music`, `Gaming`, `Art`. |
| `icon_name` | `TEXT` | `NOT NULL` | Lucide icon identifier. |
| `sort_order` | `INTEGER` | `NOT NULL DEFAULT 0` | |

#### 4. `user_interests` (Join Table)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `user_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | |
| `interest_id` | `UUID` | `NOT NULL, FK -> interests(id) ON DELETE CASCADE` | |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| *Composite PK* | `(user_id, interest_id)` | | Enforced max 15 interests per user in service layer. |

#### 5. `privacy_preferences` (1:1 Granular Privacy Controls)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `user_id` | `UUID` | `PK, FK -> users(id) ON DELETE CASCADE` | |
| `profile_visibility` | `TEXT` | `NOT NULL DEFAULT 'eligible_discovery'` `CHECK (profile_visibility IN ('eligible_discovery','connections_only','hidden'))` | Controls appearance in Discover. |
| `show_online_status` | `TEXT` | `NOT NULL DEFAULT 'connections_only'` `CHECK (show_online_status IN ('everyone_eligible','connections_only','nobody'))` | |
| `allow_session_invites_from` | `TEXT` | `NOT NULL DEFAULT 'connections_only'` `CHECK (allow_session_invites_from IN ('connections_only','compatible_matches'))` | Safe default: accepted connections only. |
| `default_camera_resolution` | `TEXT` | `NOT NULL DEFAULT '720p'` `CHECK (default_camera_resolution IN ('480p','720p','1080p'))` | |
| `default_mic_muted` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Mic starts muted by default. |
| `require_save_approval` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Always requires explicit approval for dual captures. |
| `photo_retention_days` | `INTEGER` | `NULL` `CHECK (photo_retention_days IS NULL OR photo_retention_days IN (30, 90, 365))` | Optional automatic expiry for private gallery items. |
| `show_read_receipts` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Phase 11: Reciprocal read receipt toggle (both participants must enable to see "Seen"). |
| `show_typing_indicators` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Phase 11: Controls emitting ephemeral typing indicators over `/ws`. |
| `allow_message_requests` | `TEXT` | `NOT NULL DEFAULT 'eligible_users'` `CHECK (allow_message_requests IN ('connections_only','eligible_users','nobody'))` | Phase 11: Controls whether non-connected eligible users can send message requests. |
| `message_notifications_enabled` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Phase 11: Global messaging notifications preference. |
| `hide_message_previews` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Phase 11: Masks latest message preview text in conversation lists and summaries. |
| `show_activity_in_feed` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Phase 14: Controls whether lightweight connection activity events appear in connections' feeds. |
| `activity_notifications_enabled` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Phase 14: Controls whether feed likes, comments, replies, and connection activity create `feed_notifications`. |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |

---

### 3.2 Social Graph & Discovery

#### 6. `connection_requests`
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | |
| `sender_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | |
| `recipient_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | `CHECK (sender_id <> recipient_id)` |
| `note` | `TEXT` | `NOT NULL DEFAULT ''` `CHECK (char_length(note) <= 160)` | Optional intro note. |
| `status` | `TEXT` | `NOT NULL DEFAULT 'pending'` `CHECK (status IN ('pending','accepted','declined','withdrawn'))` | |
| `responded_at` | `TIMESTAMPTZ` | `NULL` | |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |

#### 7. `connections` (Accepted Mutual Connections)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | |
| `user_a_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | Canonical ordering: `CHECK (user_a_id < user_b_id)`. |
| `user_b_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | |
| `status` | `TEXT` | `NOT NULL DEFAULT 'active'` `CHECK (status IN ('active','removed'))` | |
| `last_session_at` | `TIMESTAMPTZ` | `NULL` | Powers connection history sorting. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| *Unique* | `(user_a_id, user_b_id)` | | Prevents duplicate pair records. |

#### 8. `favorites` (Polymorphic or Dedicated User Favorites for Connections & Gallery Items)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | |
| `user_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | Owner of the favorite. |
| `target_type` | `TEXT` | `NOT NULL` `CHECK (target_type IN ('connection','gallery_item'))` | |
| `target_id` | `UUID` | `NOT NULL` | References `connections.id` or `gallery_items.id`. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| *Unique* | `(user_id, target_type, target_id)` | | Idempotent toggling. |

---

### 3.3 Real-Time Sessions & Photobooth

#### 9. `sessions` (Deployed in Phase 4 — Authoritative Communication Sessions)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | Room identifier. |
| `host_user_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | Initiating participant. |
| `guest_user_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | Invited mutual connection (`CHECK (host_user_id <> guest_user_id)`). |
| `user_a_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | Canonical ordering: `CHECK (user_a_id < user_b_id)`. |
| `user_b_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | Used with partial unique index to prevent duplicate active sessions per pair. |
| `status` | `TEXT` | `NOT NULL DEFAULT 'invitation_pending'` `CHECK (status IN ('invitation_pending','invitation_accepted','ready','connecting','connected','reconnecting','ended','failed','expired'))` | Authoritative 9-state lifecycle. |
| `invite_expires_at` | `TIMESTAMPTZ` | `NOT NULL` | 60 seconds from invitation creation. |
| `session_expires_at` | `TIMESTAMPTZ` | `NOT NULL` | 60-minute maximum session TTL. |
| `started_at` | `TIMESTAMPTZ` | `NULL` | Timestamp when session reached `connected`. |
| `ended_at` | `TIMESTAMPTZ` | `NULL` | Timestamp on terminal transition (`ended`, `failed`, `expired`). |
| `end_reason` | `TEXT` | `NULL` | e.g., `'participant_left'`, `'invite_declined'`, `'invite_canceled'`, `'invite_expired'`, `'peer_disconnected'`, `'blocked'`, `'account_deleted'`, `'session_expired'`. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| *Partial Unique* | `(user_a_id, user_b_id) WHERE status NOT IN ('ended','failed','expired')` | | Guarantees at most one active/pending session per mutual pair. |

#### 9b. `session_invitations` (Deployed in Phase 4 — Structured Session Invite Record)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | |
| `session_id` | `UUID` | `NOT NULL UNIQUE, FK -> sessions(id) ON DELETE CASCADE` | 1:1 with `sessions`. |
| `sender_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | `CHECK (sender_id <> recipient_id)`. |
| `recipient_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | |
| `note` | `TEXT` | `NOT NULL DEFAULT ''` `CHECK (char_length(note) <= 160)` | Optional invite note. |
| `status` | `TEXT` | `NOT NULL DEFAULT 'pending'` `CHECK (status IN ('pending','accepted','declined','canceled','expired'))` | |
| `expires_at` | `TIMESTAMPTZ` | `NOT NULL` | 60-second TTL. |
| `responded_at` | `TIMESTAMPTZ` | `NULL` | |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |

#### 10. `session_participants` (Deployed in Phase 4 — Explicit Consent & Presence Audit)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `session_id` | `UUID` | `NOT NULL, FK -> sessions(id) ON DELETE CASCADE` | |
| `user_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | |
| `role` | `TEXT` | `NOT NULL` `CHECK (role IN ('host','guest'))` | |
| `media_consent_granted` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Both participants must be `TRUE` before SDP/ICE relay or media activation. |
| `media_consent_at` | `TIMESTAMPTZ` | `NULL` | Explicit informed consent timestamp. |
| `camera_enabled` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Defaults OFF; DB `CHECK ((camera_enabled = false AND mic_enabled = false) OR media_consent_granted = true)`. |
| `mic_enabled` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Defaults OFF; guarded by same DB-level consent `CHECK`. |
| `is_connected` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Current WebSocket presence flag. |
| `last_seen_at` | `TIMESTAMPTZ` | `NULL` | Updated on join/heartbeat/disconnect. |
| `joined_at` | `TIMESTAMPTZ` | `NULL` | |
| `left_at` | `TIMESTAMPTZ` | `NULL` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| *Composite PK* | `(session_id, user_id)` | | |

#### 10b. `session_events` (Deployed in Phase 4 — Session Lifecycle Audit Trail)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | |
| `session_id` | `UUID` | `NOT NULL, FK -> sessions(id) ON DELETE CASCADE` | |
| `actor_user_id` | `UUID` | `NULL, FK -> users(id) ON DELETE SET NULL` | Nullable for system timeouts/expirations. |
| `event_type` | `TEXT` | `NOT NULL` | e.g., `'invitation_sent'`, `'invitation_accepted'`, `'media_consent_updated'`, `'state_changed'`, `'terminated'`. |
| `from_status` | `TEXT` | `NULL` | Previous lifecycle state. |
| `to_status` | `TEXT` | `NULL` | New lifecycle state. |
| `metadata` | `JSONB` | `NOT NULL DEFAULT '{}'` | Structured non-PII diagnostic metadata (e.g., end reason). |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |

#### 11. `photo_layouts` (Seeded Catalog of 8+ Layouts)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `TEXT` | `PK` | e.g., `classic_two_panel`, `vertical_split`, `horizontal_split`, `four_frame_strip`, `polaroid`, `collage`, `minimalist_studio`, `film_sprocket`, `duet_pip`. |
| `name` | `TEXT` | `NOT NULL` | Display name. |
| `description` | `TEXT` | `NOT NULL` | |
| `slot_count` | `INTEGER` | `NOT NULL` | Number of captured frames (1–4). |
| `aspect_ratio` | `TEXT` | `NOT NULL` | e.g., `'1:3'`, `'4:3'`, `'4:5'`. |
| `supports_dual` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | |
| `template_config` | `JSONB` | `NOT NULL` | Normalized slot coordinates, margins, default frame geometry. |
| `sort_order` | `INTEGER` | `NOT NULL DEFAULT 0` | |

#### 12. `filters` (Seeded Catalog of 10+ Filter Presets)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `TEXT` | `PK` | e.g., `natural`, `vintage`, `bw`, `warm`, `cool`, `film`, `soft_light`, `retro`, `pastel`, `cartoon`. |
| `name` | `TEXT` | `NOT NULL` | |
| `css_preview_filter` | `TEXT` | `NOT NULL` | Fast GPU preview filter string. |
| `default_params` | `JSONB` | `NOT NULL` | `{ brightness, contrast, saturation, temperature, exposure, vignette, grain, blur, overlay }`. |
| `sort_order` | `INTEGER` | `NOT NULL DEFAULT 0` | |

#### 13. `stickers` (Seeded Catalog of Frames/Stickers/Decorations)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `TEXT` | `PK` | e.g., `sparkle_gold`, `tape_cream`, `heart_doodle`. |
| `name` | `TEXT` | `NOT NULL` | |
| `category` | `TEXT` | `NOT NULL` | `stickers`, `seasonal`, `frames`, `stamps`. |
| `asset_type` | `TEXT` | `NOT NULL` `CHECK (asset_type IN ('svg','frame_theme','emoji'))` | |
| `asset_payload` | `JSONB` | `NOT NULL` | Safe sanitized SVG path data or theme token definition (never raw untrusted HTML). |
| `sort_order` | `INTEGER` | `NOT NULL DEFAULT 0` | |

#### 14. `photo_sessions` (A Capture Sequence Within a Booth Session)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | |
| `session_id` | `UUID` | `NOT NULL, FK -> sessions(id) ON DELETE CASCADE` | |
| `layout_id` | `TEXT` | `NOT NULL, FK -> photo_layouts(id)` | Initial chosen layout. |
| `countdown_seconds` | `INTEGER` | `NOT NULL DEFAULT 3` `CHECK (countdown_seconds IN (0, 3, 5, 10))` | |
| `shot_count` | `INTEGER` | `NOT NULL DEFAULT 4` `CHECK (shot_count BETWEEN 1 AND 6)` | |
| `save_consent_status` | `TEXT` | `NOT NULL DEFAULT 'pending'` `CHECK (save_consent_status IN ('pending','approved_all','declined_discarded'))` | Dual captures require `approved_all`. |
| `consented_user_ids` | `UUID[]` | `NOT NULL DEFAULT '{}'` | Tracks explicit participant save approvals. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |

#### 15. `photo_assets` (Deployed in Phase 7 — Private Object Storage Pointers Only; Zero Binaries or Signed URLs in PG)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | Opaque media asset identifier served via `/api/media/:assetId`. |
| `owner_user_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | Uploading/owning user. |
| `media_category` | `TEXT` | `NOT NULL` `CHECK (media_category IN ('original_capture','photobooth_composition','edited_composition','exported_image','thumbnail','avatar'))` | |
| `status` | `TEXT` | `NOT NULL DEFAULT 'uploaded'` `CHECK (status IN ('pending_upload','uploaded','deleting','deleted','cleanup_pending'))` | Durable lifecycle state for safe rollback & deletion. |
| `mime_type` | `TEXT` | `NOT NULL` `CHECK (mime_type IN ('image/webp','image/png','image/jpeg'))` | Validated server-side via magic bytes. |
| `byte_size` | `INTEGER` | `NOT NULL` `CHECK (byte_size > 0 AND byte_size <= 10485760)` | Hard 10 MB cap (`MEDIA_MAX_UPLOAD_BYTES`). |
| `width` | `INTEGER` | `NOT NULL` `CHECK (width BETWEEN 16 AND 8192)` | Intrinsic pixel width parsed from binary header. |
| `height` | `INTEGER` | `NOT NULL` `CHECK (height BETWEEN 16 AND 8192)` | Intrinsic pixel height parsed from binary header. |
| `storage_provider` | `TEXT` | `NOT NULL` `CHECK (storage_provider IN ('supabase','gcs','local_private'))` | Backing `MediaStorageAdapter` (`supabase` targeting private bucket `duet-booth`). |
| `storage_key` | `TEXT` | `NOT NULL UNIQUE` | Unpredictable server-generated object path (`private/v1/<ownerHash16>/<yyyy>/<mm>/<category>_<rand32>.<ext>`). Never leaks user UUIDs, public URLs, or signed URLs. |
| `checksum_sha256` | `TEXT` | `NOT NULL` | SHA-256 content integrity digest. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| `deleted_at` | `TIMESTAMPTZ` | `NULL` | Timestamp when object deletion completed. |

#### 16. `photos` (Deployed in Phase 7 — Private Gallery Entries, Metadata & Non-Destructive Studio Recipes)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | |
| `owner_user_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | Private-by-default owner. |
| `session_id` | `UUID` | `NULL, FK -> sessions(id) ON DELETE SET NULL` | Optional originating Phase 4/5 session. |
| `co_participant_user_id` | `UUID` | `NULL, FK -> users(id) ON DELETE SET NULL` | `CHECK (co_participant_user_id IS NULL OR co_participant_user_id <> owner_user_id)`. |
| `capture_mode` | `TEXT` | `NOT NULL DEFAULT 'solo'` `CHECK (capture_mode IN ('solo','dual','upload','sample'))` | |
| `media_category` | `TEXT` | `NOT NULL DEFAULT 'photobooth_composition'` `CHECK (media_category IN ('photobooth_composition','edited_composition','exported_image'))` | |
| `layout_id` | `TEXT` | `NOT NULL` | Authoritative Phase 5/6 layout ID. |
| `title` | `TEXT` | `NOT NULL DEFAULT ''` `CHECK (char_length(title) <= 120)` | |
| `caption` | `TEXT` | `NOT NULL DEFAULT ''` `CHECK (char_length(caption) <= 240)` | |
| `primary_asset_id` | `UUID` | `NOT NULL, FK -> photo_assets(id) ON DELETE CASCADE` | Full-resolution rendered composition in private storage. |
| `thumbnail_asset_id` | `UUID` | `NULL, FK -> photo_assets(id) ON DELETE SET NULL` | Optimized gallery grid thumbnail. |
| `source_asset_ids` | `UUID[]` | `NOT NULL DEFAULT '{}'::uuid[]` | Preserved source frame assets enabling non-destructive Studio re-editing. |
| `edit_recipe` | `JSONB` | `NULL` | Full Phase 6 `StudioEditRecipe` JSONB for non-destructive reopening, including optional validated `v1.3.1` / `v1.3.2` capture metadata (`boothFilterId`, `boothFrameId`). Zero image binaries stored here. |
| `is_favorite` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Fast indexed favorite toggle. |
| `collection_name` | `TEXT` | `NOT NULL DEFAULT 'Unsorted'` `CHECK (char_length(collection_name) BETWEEN 1 AND 60)` | User album/collection organization. |
| `idempotency_key` | `TEXT` | `NULL` | Partial unique `(owner_user_id, idempotency_key)` prevents duplicate uploads on retry. |
| `deletion_status` | `TEXT` | `NOT NULL DEFAULT 'active'` `CHECK (deletion_status IN ('active','deleting','deleted','cleanup_pending'))` | Tracks honest storage cleanup completion. |
| `expires_at` | `TIMESTAMPTZ` | `NULL` | Computed from `privacy_preferences.photo_retention_days` when set. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| `deleted_at` | `TIMESTAMPTZ` | `NULL` | |

#### 17. `photo_shares` (Deployed in Phase 7 — Explicit Consent-Gated Sharing With Accepted Connections)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | |
| `photo_id` | `UUID` | `NOT NULL, FK -> photos(id) ON DELETE CASCADE` | |
| `owner_user_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | `CHECK (owner_user_id <> recipient_user_id)`. |
| `recipient_user_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | Must be an active accepted mutual connection with zero blocks. |
| `requires_dual_consent` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | `TRUE` when photo depicts a co-participant other than the recipient. |
| `co_participant_user_id` | `UUID` | `NULL, FK -> users(id) ON DELETE SET NULL` | Depicted co-participant who must approve third-party sharing and can revoke at any time. |
| `status` | `TEXT` | `NOT NULL DEFAULT 'pending_consent'` `CHECK (status IN ('pending_consent','active','declined','revoked','removed_by_recipient'))` | Media read access is strictly denied unless `status = 'active'`. |
| `note` | `TEXT` | `NOT NULL DEFAULT ''` `CHECK (char_length(note) <= 200)` | Optional share message. |
| `shared_at` | `TIMESTAMPTZ` | `NULL` | Timestamp when all required consents were approved and share became `active`. |
| `revoked_at` | `TIMESTAMPTZ` | `NULL` | |
| `revoked_by_user_id` | `UUID` | `NULL, FK -> users(id) ON DELETE SET NULL` | |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| *Partial Unique* | `(photo_id, recipient_user_id) WHERE status IN ('pending_consent','active')` | | Prevents duplicate active/pending shares for the same recipient. |

#### 18. `photo_consents` (Deployed in Phase 7 — Explicit Save & Share Consent Audit Log)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | |
| `photo_id` | `UUID` | `NOT NULL, FK -> photos(id) ON DELETE CASCADE` | |
| `share_id` | `UUID` | `NULL, FK -> photo_shares(id) ON DELETE CASCADE` | `NULL` for save consents; set for share consents. |
| `consent_type` | `TEXT` | `NOT NULL` `CHECK (consent_type IN ('owner_save','dual_save_co_participant','owner_share','recipient_share_consent','co_participant_share_consent'))` | |
| `actor_user_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | User whose explicit consent is recorded/requested. |
| `intended_recipient_user_id` | `UUID` | `NULL, FK -> users(id) ON DELETE SET NULL` | |
| `decision` | `TEXT` | `NOT NULL DEFAULT 'pending'` `CHECK (decision IN ('pending','approved','declined','revoked'))` | |
| `decided_at` | `TIMESTAMPTZ` | `NULL` | |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |

#### 18b. `photo_cleanup_jobs` (Deployed in Phase 7 — Durable Storage Rollback & Deletion Queue)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | |
| `storage_provider` | `TEXT` | `NOT NULL` | Provider identifier (`supabase`, `gcs`, `local_private`). |
| `storage_key` | `TEXT` | `NOT NULL` | Exact private object key queued for retry deletion. |
| `reason` | `TEXT` | `NOT NULL` `CHECK (reason IN ('upload_rollback','photo_delete','account_delete','retention_expired'))` | |
| `attempts` | `INTEGER` | `NOT NULL DEFAULT 0` | Retry count. |
| `last_error` | `TEXT` | `NULL` | Sanitized error diagnostic (never contains secrets/URLs). |
| `status` | `TEXT` | `NOT NULL DEFAULT 'pending'` `CHECK (status IN ('pending','completed','failed'))` | |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |

---

### 3.4 Safety, Blocking & Moderation

#### 19. `blocks`
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | |
| `blocker_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | |
| `blocked_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | `CHECK (blocker_id <> blocked_id)` |
| `reason` | `TEXT` | `NULL` | Optional personal note. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| *Unique* | `(blocker_id, blocked_id)` | | |

#### 20. `reports`
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | |
| `reporter_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | |
| `reported_user_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | |
| `session_id` | `UUID` | `NULL, FK -> sessions(id) ON DELETE SET NULL` | Session context if reported in-booth. |
| `conversation_id` | `UUID` | `NULL, FK -> conversations(id) ON DELETE SET NULL` | Phase 11: Conversation context when reporting a message. |
| `message_id` | `UUID` | `NULL, FK -> messages(id) ON DELETE SET NULL` | Phase 11: Specific reported message reference. |
| `post_id` | `UUID` | `NULL, FK -> feed_posts(id) ON DELETE SET NULL` | Phase 14: Specific reported feed post (`reports_target_type_v3_check` adds `'feed_post'`, `'post_comment'`). |
| `comment_id` | `UUID` | `NULL, FK -> post_comments(id) ON DELETE SET NULL` | Phase 14: Specific reported post comment reference. |
| `category` | `TEXT` | `NOT NULL` `CHECK (category IN ('harassment','inappropriate_content','underage_concern','impersonation','spam','non_consensual_sharing','privacy_violation','other'))` | |
| `description` | `TEXT` | `NOT NULL DEFAULT ''` `CHECK (char_length(description) <= 1000)` | |
| `status` | `TEXT` | `NOT NULL DEFAULT 'open'` `CHECK (status IN ('open','reviewing','needs_more_review','resolved','dismissed'))` | |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |

#### 21. `moderation_actions`
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | |
| `report_id` | `UUID` | `NULL, FK -> reports(id) ON DELETE SET NULL` | |
| `target_user_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | |
| `target_photo_id` | `UUID` | `NULL, FK -> photos(id) ON DELETE SET NULL` | Optional restricted/restored photo target. |
| `target_share_id` | `UUID` | `NULL, FK -> photo_shares(id) ON DELETE SET NULL` | Optional revoked share target. |
| `target_post_id` | `UUID` | `NULL` | Phase 14: Optional restricted/restored feed post target. |
| `target_comment_id` | `UUID` | `NULL` | Phase 14: Optional restricted/restored feed comment target. |
| `moderator_id` | `UUID` | `NULL, FK -> users(id) ON DELETE SET NULL` | NULL for automated rate-limit/safety triggers. |
| `action_type` | `TEXT` | `NOT NULL` `CHECK` (`moderation_actions_type_v2_check`) | Covers report triage, account standing, media/share actions, and Phase 14 `'restrict_post'`, `'restore_post'`, `'restrict_comment'`, `'restore_comment'`. |
| `reason` | `TEXT` | `NOT NULL` `CHECK (char_length(reason) BETWEEN 1 AND 1000)` | |
| `expires_at` | `TIMESTAMPTZ` | `NULL` | For temporary restrictions/cooldowns. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |

---

### 3.5 Social Messaging System (Deployed in Phase 11 — 6 Live Tables)

#### 22. `conversations` (Canonical 1:1 Private Conversation Root)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | Conversation UUID. |
| `user_a_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | Canonical ordering: `CHECK (user_a_id < user_b_id)`. |
| `user_b_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | Prevents duplicate 1:1 conversations for any user pair. |
| `status` | `TEXT` | `NOT NULL DEFAULT 'active'` `CHECK (status IN ('active','archived'))` | |
| `theme` | `TEXT` | `NOT NULL DEFAULT 'warm_studio'` `CHECK (theme IN ('warm_studio','darkroom','lavender','midnight','soft_peach','minimal'))` | Accessible theme preset shared by conversation. |
| `last_message_id` | `UUID` | `NULL` | Latest non-purged message UUID. |
| `last_message_at` | `TIMESTAMPTZ` | `NULL` | Powers inbox sorting. |
| `last_message_preview` | `TEXT` | `NOT NULL DEFAULT ''` `CHECK (char_length(last_message_preview) <= 180)` | Plain-text preview (masked when `hide_message_previews = true`). |
| `last_message_sender_id` | `UUID` | `NULL, FK -> users(id) ON DELETE SET NULL` | |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| *Unique* | `(user_a_id, user_b_id)` | | Guarantees at most one 1:1 conversation per pair. |

#### 23. `conversation_participants` (Per-User Unread, Read State, Mute & Visibility)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `conversation_id` | `UUID` | `NOT NULL, FK -> conversations(id) ON DELETE CASCADE` | |
| `user_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | |
| `last_read_message_id` | `UUID` | `NULL` | Last read message cursor. |
| `last_read_at` | `TIMESTAMPTZ` | `NULL` | Used for reciprocal read receipts when both users opt in. |
| `unread_count` | `INTEGER` | `NOT NULL DEFAULT 0` `CHECK (unread_count >= 0)` | Server-maintained unread counter. |
| `notifications_muted` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Per-conversation mute toggle. |
| `is_hidden` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Soft-hide conversation for this participant until new message arrives. |
| `hidden_at` | `TIMESTAMPTZ` | `NULL` | |
| `cleared_before_at` | `TIMESTAMPTZ` | `NULL` | Excludes older messages for this participant after delete/hide-for-me. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| *Composite PK* | `(conversation_id, user_id)` | | |

#### 24. `message_requests` (Non-Connection Inbox Gate)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | |
| `sender_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | `CHECK (sender_id <> recipient_id)`. |
| `recipient_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | |
| `initial_message_text` | `TEXT` | `NOT NULL` `CHECK (char_length(initial_message_text) BETWEEN 1 AND 500)` | Initial request note delivered on acceptance. |
| `status` | `TEXT` | `NOT NULL DEFAULT 'pending'` `CHECK (status IN ('pending','accepted','declined','canceled','expired'))` | |
| `conversation_id` | `UUID` | `NULL, FK -> conversations(id) ON DELETE SET NULL` | Linked upon acceptance. |
| `expires_at` | `TIMESTAMPTZ` | `NOT NULL` | 14-day TTL. |
| `responded_at` | `TIMESTAMPTZ` | `NULL` | |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| *Partial Unique* | `(sender_id, recipient_id) WHERE status = 'pending'` | | Prevents duplicate active message requests. |

#### 25. `messages` (Persistent Text, Photo & System Messages)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | |
| `conversation_id` | `UUID` | `NOT NULL, FK -> conversations(id) ON DELETE CASCADE` | |
| `sender_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | |
| `message_type` | `TEXT` | `NOT NULL DEFAULT 'text'` `CHECK (message_type IN ('text','photo','system'))` | |
| `body_text` | `TEXT` | `NOT NULL DEFAULT ''` `CHECK (char_length(body_text) <= 2000)` | Plain-text body (cleared when deleted for everyone). |
| `reply_to_message_id` | `UUID` | `NULL` | Must belong to the same `conversation_id`. |
| `client_idempotency_key` | `TEXT` | `NULL` | Partial unique `(conversation_id, sender_id, client_idempotency_key)` prevents duplicate sends on reconnect/retry. |
| `edited_at` | `TIMESTAMPTZ` | `NULL` | Permitted within 15-minute sender window on non-deleted text messages. |
| `deleted_for_everyone_at` | `TIMESTAMPTZ` | `NULL` | Redacts body & revokes attachments for all participants. |
| `deleted_by_user_id` | `UUID` | `NULL, FK -> users(id) ON DELETE SET NULL` | |
| `hidden_for_user_ids` | `UUID[]` | `NOT NULL DEFAULT '{}'::uuid[]` | Per-user "delete for me" list. |
| `system_event_type` | `TEXT` | `NULL` | e.g., `'request_accepted'`, `'theme_updated'`. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |

#### 26. `message_reactions` (Per-User Curated Emoji Reactions)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | |
| `message_id` | `UUID` | `NOT NULL, FK -> messages(id) ON DELETE CASCADE` | |
| `user_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | |
| `emoji` | `TEXT` | `NOT NULL` `CHECK (char_length(emoji) BETWEEN 1 AND 16)` | Validated against 7 curated emojis in domain layer. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| *Unique* | `(message_id, user_id, emoji)` | | Toggle-safe per-user reaction uniqueness. |

#### 27. `message_attachments` (Private Photo Attachment References — Zero Binaries)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | |
| `message_id` | `UUID` | `NOT NULL, FK -> messages(id) ON DELETE CASCADE` | |
| `conversation_id` | `UUID` | `NOT NULL, FK -> conversations(id) ON DELETE CASCADE` | |
| `sender_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | |
| `photo_id` | `UUID` | `NULL, FK -> photos(id) ON DELETE SET NULL` | Links to owned private gallery photo. |
| `asset_id` | `UUID` | `NULL, FK -> photo_assets(id) ON DELETE SET NULL` | Primary composition asset authorized for conversation participants. |
| `thumbnail_asset_id` | `UUID` | `NULL, FK -> photo_assets(id) ON DELETE SET NULL` | Optional thumbnail asset. |
| `caption` | `TEXT` | `NOT NULL DEFAULT ''` `CHECK (char_length(caption) <= 240)` | |
| `status` | `TEXT` | `NOT NULL DEFAULT 'active'` `CHECK (status IN ('active','revoked','deleted'))` | Immediately updated on photo delete, message delete, block, or account deletion. |
| `revoked_at` | `TIMESTAMPTZ` | `NULL` | |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |

---

## 4. Indexing Strategy

| Table | Index | Purpose |
| --- | --- | --- |
| `users` | `UNIQUE (auth_uid)`, `INDEX (age_tier, account_status)` | Fast auth lookup & cohort-isolated discovery scans. |
| `profiles` | `UNIQUE (username)`, `INDEX (availability_status)` | Handle lookup & online filter. |
| `user_interests` | `INDEX (interest_id, user_id)` | Reverse index for interest-based compatibility candidate retrieval. |
| `connection_requests` | `INDEX (recipient_id, status)`, `INDEX (sender_id, status)` | Fast inbox/outbox request queues + spam rate-check queries. |
| `connections` | `INDEX (user_a_id, status)`, `INDEX (user_b_id, status)` | Fast connection list & authorization checks. |
| `blocks` | `INDEX (blocker_id)`, `INDEX (blocked_id)` | Bidirectional `NOT EXISTS` exclusion in discovery, invites, and shares. |
| `sessions` | `UNIQUE (user_a_id, user_b_id) WHERE status NOT IN ('ended','failed','expired')`, `INDEX (status, invite_expires_at)`, `INDEX (status, session_expires_at)` | Single active session per pair & fast TTL expiration sweeps. |
| `session_invitations` | `UNIQUE (session_id)`, `INDEX (recipient_id, status)`, `INDEX (sender_id, status)` | Fast incoming/outgoing invitation queries. |
| `session_participants` | `PK (session_id, user_id)`, `INDEX (user_id, session_id)` | Session membership & active-session authorization. |
| `session_events` | `INDEX (session_id, created_at)` | Ordered lifecycle audit trail lookup. |
| `photo_assets` | `UNIQUE (storage_key)`, `INDEX (owner_user_id, status, created_at)` | Private asset lookup, integrity uniqueness, and cleanup scans. |
| `photos` | `INDEX (owner_user_id, deletion_status, created_at)`, `INDEX (owner_user_id, is_favorite, created_at)`, `INDEX (owner_user_id, collection_name, created_at)`, `INDEX (session_id)`, `UNIQUE (owner_user_id, idempotency_key) WHERE idempotency_key IS NOT NULL`, `INDEX (expires_at) WHERE expires_at IS NOT NULL` | Fast private gallery keyset pagination, favorites/collection filtering, idempotent retries, and retention sweeps. |
| `photo_shares` | `UNIQUE (photo_id, recipient_user_id) WHERE status IN ('pending_consent','active')`, `INDEX (recipient_user_id, status, created_at)`, `INDEX (owner_user_id, status, created_at)`, `INDEX (co_participant_user_id, status, created_at)` | Fast "Shared With Me", owner share lists, and co-participant consent queries. |
| `photo_consents` | `INDEX (actor_user_id, decision, created_at)`, `INDEX (share_id)` | Fast pending consent inbox & audit lookup. |
| `photo_cleanup_jobs` | `INDEX (status, created_at)` | Durable failed-delete retry queue. |
| `reports` | `INDEX (status, created_at DESC)`, `INDEX (reported_user_id)` | Moderation triage queue & repeat-offender detection. |
| `conversations` | `UNIQUE (user_a_id, user_b_id)`, `INDEX (last_message_at DESC)` | Deduplicated 1:1 pair lookup & recent inbox ordering. |
| `conversation_participants` | `PK (conversation_id, user_id)`, `INDEX (user_id, is_hidden, updated_at)` | Fast per-user visible inbox queries & unread aggregation. |
| `message_requests` | `UNIQUE (sender_id, recipient_id) WHERE status = 'pending'`, `INDEX (recipient_id, status, created_at)`, `INDEX (sender_id, status, created_at)`, `INDEX (status, expires_at)` | Pending request inbox/outbox, duplicate guard & 14-day TTL sweep. |
| `messages` | `INDEX (conversation_id, created_at, id)`, `UNIQUE (conversation_id, sender_id, client_idempotency_key) WHERE client_idempotency_key IS NOT NULL` | Keyset cursor pagination, `?after=` reconnect sync, and idempotent send dedup. |
| `message_reactions` | `UNIQUE (message_id, user_id, emoji)`, `INDEX (message_id)` | Fast reaction summary grouping & toggle. |
| `message_attachments` | `INDEX (message_id)`, `INDEX (conversation_id, status)`, `INDEX (photo_id)` | Participant media authorization & instant revocation on photo delete/block. |
| `profile_customizations` | `PK (user_id)`, `INDEX (theme_id)`, `INDEX (banner_asset_id)` | Fast single-row customization lookup per profile & private banner asset authorization. |
| `profile_widgets` | `INDEX (user_id, sort_order)` | Ordered About-tab and Featured-shelf widget retrieval per profile. |
| `profile_featured_items` | `INDEX (user_id, sort_order)`, `INDEX (photo_id)` | Ordered featured strip/album resolution & instant cleanup on photo deletion. |
| `profile_decorations` | `INDEX (user_id, placement, z_index)` | Ordered header/banner curated SVG decoration placement. |
| `studio_presets` | `INDEX (user_id, updated_at)` | Fast owner-scoped private Virtual Photo Studio preset listing sorted by recency. |
| `feed_posts` | `INDEX (created_at, id)`, `INDEX (author_user_id, created_at)`, `INDEX (photo_id)`, `INDEX (audience, moderation_status, created_at)` | Reverse-chronological keyset feed pagination, author profile feeds, instant photo-delete lookup, and audience/moderation filtering. |
| `post_reactions` | `UNIQUE (post_id, user_id)`, `INDEX (post_id, created_at)`, `INDEX (user_id, created_at)` | Server-authoritative idempotent like/unlike uniqueness and batched `viewerHasLiked` lookups. |
| `post_comments` | `INDEX (post_id, created_at, id)`, `INDEX (author_user_id, created_at)` | Chronological keyset pagination per post and author comment lookup. |
| `feed_activity_events` | `INDEX (actor_user_id, created_at)`, `INDEX (created_at, id)` | Lightweight connection activity stream retrieval. |
| `feed_notifications` | `UNIQUE (dedup_key)`, `INDEX (recipient_user_id, is_read, created_at)`, `INDEX (actor_user_id)` | Deduplicated notifications, fast unread counts & cursor pagination, and instant block-based purge. |

#### 31. `studio_presets` (Deployed in Phase 13 — Private User Virtual Studio Presets)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | Preset UUID. |
| `user_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | Strictly owner-scoped; invisible to other users. |
| `name` | `TEXT` | `NOT NULL` `CHECK (char_length(name) BETWEEN 1 AND 60)` | Plain-text preset label (rejects HTML/script markup). |
| `environment_id` | `TEXT` | `NOT NULL` `CHECK (environment_id IN ('neon_studio','cozy_room','dreamy_pastel','vintage_film_room','minimal_white_studio','sunset_lounge','arcade_night','seasonal_studio'))` | Indexed summary of active environment. |
| `layout_id` | `TEXT` | `NOT NULL DEFAULT 'classic_vertical_strip'` `CHECK (layout_id IN ('classic_vertical_strip','two_photo_horizontal','three_photo_vertical','four_photo_grid','four_photo_vertical_strip','asymmetric_editorial','two_column_collage','premium_six_story'))` | Preferred layout persisted with preset. |
| `config` | `JSONB` | `NOT NULL` | Validated `VirtualStudioConfig` (7 bounded lighting controls, seasonal palette, up to 8 curated props, optional plain-text caption). |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |

### 3.6 Activity & Social Feed (Deployed in Phase 14 — 5 Live Tables)

#### 32. `feed_posts` (Explicitly Published Photobooth Memories)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | Post UUID. |
| `author_user_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | Post owner. |
| `photo_id` | `UUID` | `NOT NULL, FK -> photos(id) ON DELETE CASCADE` | Source private gallery photo (owned by author). |
| `primary_asset_id` | `UUID` | `NOT NULL, FK -> photo_assets(id) ON DELETE CASCADE` | Rendered strip asset served via `/api/media/:assetId`. |
| `thumbnail_asset_id` | `UUID` | `NULL, FK -> photo_assets(id) ON DELETE SET NULL` | Optional thumbnail asset. |
| `caption` | `TEXT` | `NOT NULL DEFAULT ''` `CHECK (char_length(caption) <= 500)` | Plain-text caption (HTML/script rejected). |
| `audience` | `TEXT` | `NOT NULL DEFAULT 'connections_only'` `CHECK (audience IN ('connections_only','everyone','only_me'))` | Hidden profiles cannot publish `'everyone'`. |
| `layout_id` | `TEXT` | `NOT NULL DEFAULT 'classic_vertical_strip'` | Authoritative photobooth layout identifier. |
| `capture_mode` | `TEXT` | `NOT NULL DEFAULT 'solo'` `CHECK (capture_mode IN ('solo','dual'))` | |
| `studio_environment_id` | `TEXT` | `NULL` | Optional Phase 13 Virtual Studio environment extracted from `photos.edit_recipe`. |
| `moderation_status` | `TEXT` | `NOT NULL DEFAULT 'active'` `CHECK (moderation_status IN ('active','restricted'))` | Enforced live across feed, detail, and media reads. |
| `moderation_reason` | `TEXT` | `NULL` | Staff moderation reason when restricted. |
| `like_count` | `INTEGER` | `NOT NULL DEFAULT 0` `CHECK (like_count >= 0)` | Transactionally maintained server counter. |
| `comment_count` | `INTEGER` | `NOT NULL DEFAULT 0` `CHECK (comment_count >= 0)` | Transactionally maintained server counter. |
| `created_at` / `updated_at` / `deleted_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` / `NULL` | Soft-delete & keyset ordering. |

#### 33. `post_reactions` (Server-Authoritative Likes)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | |
| `post_id` | `UUID` | `NOT NULL, FK -> feed_posts(id) ON DELETE CASCADE` | |
| `user_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | |
| `reaction_type` | `TEXT` | `NOT NULL DEFAULT 'like'` `CHECK (reaction_type IN ('like'))` | |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| *Unique* | `(post_id, user_id)` | | Guarantees idempotent like/unlike counts. |

#### 34. `post_comments` (Plain-Text Comments & Replies)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | |
| `post_id` | `UUID` | `NOT NULL, FK -> feed_posts(id) ON DELETE CASCADE` | |
| `author_user_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | |
| `parent_comment_id` | `UUID` | `NULL` | Optional same-post parent comment for replies. |
| `body_text` | `TEXT` | `NOT NULL` `CHECK (char_length(body_text) BETWEEN 1 AND 500)` | Plain-text body (HTML/script rejected). |
| `moderation_status` | `TEXT` | `NOT NULL DEFAULT 'active'` `CHECK (moderation_status IN ('active','restricted'))` | |
| `moderation_reason` | `TEXT` | `NULL` | |
| `edited_at` / `deleted_at` | `TIMESTAMPTZ` | `NULL` | 15-minute author edit window; soft-delete. |
| `created_at` / `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Chronological cursor ordering. |

#### 35. `feed_activity_events` (Lightweight Connection Activity)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | |
| `actor_user_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | |
| `event_type` | `TEXT` | `NOT NULL` `CHECK (event_type IN ('post_published','album_shared','profile_updated'))` | Respects `privacy_preferences.show_activity_in_feed`. |
| `audience` | `TEXT` | `NOT NULL DEFAULT 'connections_only'` `CHECK (audience IN ('connections_only','everyone'))` | |
| `post_id` | `UUID` | `NULL, FK -> feed_posts(id) ON DELETE CASCADE` | Optional linked post. |
| `summary_text` | `TEXT` | `NOT NULL` `CHECK (char_length(summary_text) BETWEEN 1 AND 200)` | Safe server-formatted summary. |
| `metadata` | `JSONB` | `NOT NULL DEFAULT '{}'` | Structured non-PII context. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |

#### 36. `feed_notifications` (Deduplicated Persisted Activity Notifications)
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | |
| `recipient_user_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | `CHECK (recipient_user_id <> actor_user_id)`. |
| `actor_user_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | |
| `notification_type` | `TEXT` | `NOT NULL` `CHECK (notification_type IN ('post_liked','post_commented','comment_replied','connection_activity'))` | |
| `post_id` / `comment_id` / `activity_event_id` | `UUID` | `NULL, FK ON DELETE CASCADE` | Target resource pointers. |
| `dedup_key` | `TEXT` | `NOT NULL UNIQUE` | Prevents duplicate notifications on repeat triggers. |
| `summary_text` | `TEXT` | `NOT NULL` `CHECK (char_length(summary_text) BETWEEN 1 AND 240)` | |
| `is_read` / `read_at` | `BOOLEAN` / `TIMESTAMPTZ` | `NOT NULL DEFAULT FALSE` / `NULL` | Read state synced via `POST /api/notifications/read` & `/ws`. |
| `created_at` / `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |

> **Phase 14 36-Table Bootstrap Sync:** Phase 14 upgraded Cloud SQL PostgreSQL from 31 to **36 live tables** (`feed_posts`, `post_reactions`, `post_comments`, `feed_activity_events`, `feed_notifications`) plus extensions on `privacy_preferences`, `reports`, and `moderation_actions`. `src/db/bootstrap.sql` and `src/db/bootstrap.ts` are synchronized idempotently across all 36 tables and Phase 14 columns/constraints.
>
> **v1.3.1 Photobooth Simplification Backward-Compatibility Note:** The `v1.3.1` filter-first photobooth refinement is strictly client-side and UX-focused. **Zero tables or columns were dropped or modified** — `studio_presets`, `sessions.virtual_studio_state`, `sessions.virtual_studio_revision`, `photos.edit_recipe`, and `feed_posts.studio_environment_id` remain intact so historical saved captures, feed metadata, APIs, and Phase 13 tests continue operating without disruption. All 36 live Cloud SQL tables remain unchanged.
>
> **Phase 15 Admin Dashboard Zero-Migration Note (`v1.5.0`):** Phase 15 (`src/db/admin-repository.ts`) requires **zero database schema migrations** and preserves the exact 36-table Cloud SQL PostgreSQL schema. Administrative overview KPIs, user/staff directories, privacy-conscious analytics (`messages.deleted_for_everyone_at IS NULL` counts only — zero message body or private asset content reads), moderation summaries, and read-only audit log queries run as parameterized Drizzle SQL aggregates over `users`, `profiles`, `connections`, `sessions`, `photos`, `feed_posts`, `messages`, `reports`, `moderation_actions`, and `safety_audit_events`. Role changes and disable/restore actions serialize safely inside PostgreSQL transactions using `pg_advisory_xact_lock(hashtext('duetbooth:admin:role_and_status'))` to enforce last-active-administrator protection atomically.

---

## 5. Row-Level Security (RLS) & Server Authorization Model

Because all client traffic terminates at our Express API (`server.ts`) rather than direct browser-to-PostgreSQL connections, access control is enforced with **two layers of defense**:

1. **Mandatory Server-Side Authorization (Primary):** Every route resolves `req.authUser` from a verified Firebase ID token, maps to `users.id`, and scopes every Drizzle query explicitly by `owner_user_id`, `participant`, `connection`, `age_tier`, and `!blocked`.
2. **PostgreSQL Row-Level Security Policies (Defense-in-Depth):**
   - RLS enabled on `users`, `privacy_preferences`, `gallery_items`, `gallery_item_shares`, `photos`, `photo_assets`, `blocks`, and `reports`.
   - Transactional DB helpers execute `SET LOCAL app.current_user_id = '<uuid>'` inside `db.transaction(...)` for user-scoped queries.
   - Example policy rules:
     - `users`: `id = current_setting('app.current_user_id', true)::uuid`
     - `gallery_items`: `owner_user_id = current_user_id` OR exists an `'approved'` row in `gallery_item_shares` where `recipient_user_id = current_user_id`.
     - `photo_assets`: Accessible ONLY if `purpose = 'avatar'` (for non-blocked eligible users) OR `owner_user_id = current_user_id` OR referenced by a `photos` row where `current_user_id = ANY(participant_user_ids)` OR referenced by an `'approved'` `gallery_item_shares` row for `current_user_id`.

---

## 6. Data Retention & Cascade Deletion Rules

| Data Category | Default Retention | Deletion Behavior |
| --- | --- | --- |
| **Live Video / Audio Streams** | `0 seconds` (ephemeral P2P WebRTC only) | Never recorded or persisted on server. |
| **Declined Dual-Capture Shots** | `0 seconds` (discarded immediately) | Deleted from memory & temporary buffers if either participant declines save consent. |
| **Private Gallery Items & Assets** | Indefinite (or user-configured 30 / 90 / 365 days via `privacy_preferences.photo_retention_days`) | Hard-deleted immediately on user delete or scheduled retention sweep (`expires_at <= NOW()`). |
| **Session Metadata & Shared Studio State** | 90 days for session history | Anonymized/removed on account deletion (`sessions.virtual_studio_state` cleared with session lifecycle). |
| **Private Virtual Studio Presets (`studio_presets`)** | Persistent until deleted by owner or account deleted | Immediately hard-deleted on `DELETE /api/studio-presets/:presetId` or cascaded via `ON DELETE CASCADE` on `DELETE /api/me`. |
| **Safety Reports & Moderation Actions** | 365 days minimum (safety compliance) | Reporter/target PII minimized upon account deletion while preserving anonymized abuse audit signals where required. |
| **Private Messages & Requests** | Persistent until user deletes/hides or account is deleted | Deleting a photo or blocking immediately sets affected `message_attachments.status` to `'deleted'` / `'revoked'` and cancels pending `message_requests`; deleting an account cascades deletion across `conversations`, `conversation_participants`, `message_requests`, `messages`, `message_reactions`, and `message_attachments`. |
| **Profile Customization & Private Banners** | Persistent until reset (`POST /api/me/profile-customization/reset`), replaced, or account deleted | Deleting a private photo immediately removes referencing `profile_featured_items`; replacing/removing/resetting a custom banner queues private storage cleanup via `MediaStorageAdapter`; deleting an account cascades across `profile_customizations`, `profile_widgets`, `profile_featured_items`, and `profile_decorations`. |
| **Activity Feed Posts, Comments & Notifications** | Persistent until user deletes post/comment/photo or deletes account | Deleting an underlying `photos` row immediately removes/invalidates referencing `feed_posts`; blocking immediately hides cross-user posts/comments/media and purges cross-user `feed_notifications`; deleting an account cascades across `feed_posts`, `post_reactions`, `post_comments`, `feed_activity_events`, and `feed_notifications`. |
| **Full Account Deletion (`DELETE /api/me`)** | Immediate execution | Terminates active WebSocket sessions, cascades deletion across all owned tables (`users`, `profiles`, `privacy_preferences`, `user_interests`, `connections`, `blocks`, `conversations`, `messages`, `message_requests`, `profile_customizations`, `profile_widgets`, `profile_featured_items`, `profile_decorations`, `studio_presets`, `feed_posts`, `post_reactions`, `post_comments`, `feed_activity_events`, `feed_notifications`, `photos`, and owned `photo_assets`), and revokes auth identity. |
