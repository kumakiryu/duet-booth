# DuetBooth — Database Architecture & Schema (Phase 0)

**Version:** 1.0.0 (Phase 9 Verified — 20 Live Tables in Cloud SQL PostgreSQL)  
**Status:** Phases 2–8 Relational Schema (20 Tables) Audited & Verified in Cloud SQL (`ai-studio-fe770920`, `asia-southeast1`) with Zero `BYTEA` Columns, Full FK/CHECK/Partial-Unique Index Integrity, and Zero Leftover Test Rows; Private Image Binaries Stored Exclusively in Private Object Storage via `MediaStorageAdapter` (Primary Target: Supabase Storage `duet-booth`, Live Remote Probe Blocked Pending `SUPABASE_SERVICE_ROLE_KEY`) — Cloud SQL Remains Sole Relational Database (Awaiting Phase 10 Authorization; Phase 10 has NOT started)  
**Target Engine:** PostgreSQL 16+ (Cloud SQL for PostgreSQL via Drizzle ORM)  
**Deployed in Phases 2–8 (`src/db/schema.ts`):** `users` (with Phase 8 `restriction_reason`, `restriction_expires_at`, `warning_count`, and `users_account_status_v2_check` covering `active | restricted | suspended | disabled | deleted`), `profiles`, `interests` (24 seeded rows across 7 categories), `user_interests`, `privacy_preferences`, `blocks`, `connection_requests`, `connections`, `sessions`, `session_invitations`, `session_participants`, `session_events`, `photo_assets`, `photos` (with Phase 8 `moderation_status`, `moderation_reason`, `moderated_at`, `moderated_by_user_id`), `photo_shares`, `photo_consents`, `photo_cleanup_jobs`, `reports` (upgraded in Phase 8 with `target_type`, `session_id`, `photo_id`, `share_id`, `resolution_notes`, `reviewed_by_user_id`, `reviewed_at`, `updated_at`, `privacy_violation` category, and `needs_more_review` status), and **Phase 8 live tables**: `moderation_actions` (immutable audit trail of all 11 staff actions with non-empty `reason` constraint) and `safety_audit_events` (server-timestamped security & moderation audit events with sanitized JSONB metadata and zero secrets/PII). Layout/filter/frame/sticker registries remain code-defined (`src/lib/photobooth/layouts.ts`, `src/lib/studio/*`).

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
| `edit_recipe` | `JSONB` | `NULL` | Full Phase 6 `StudioEditRecipe` JSONB for non-destructive reopening. |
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
| `category` | `TEXT` | `NOT NULL` `CHECK (category IN ('harassment','inappropriate_content','underage_concern','impersonation','spam','non_consensual_sharing','other'))` | |
| `description` | `TEXT` | `NOT NULL DEFAULT ''` `CHECK (char_length(description) <= 1000)` | |
| `status` | `TEXT` | `NOT NULL DEFAULT 'open'` `CHECK (status IN ('open','under_review','resolved','dismissed'))` | |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | |

#### 21. `moderation_actions`
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PK DEFAULT gen_random_uuid()` | |
| `report_id` | `UUID` | `NULL, FK -> reports(id) ON DELETE SET NULL` | |
| `target_user_id` | `UUID` | `NOT NULL, FK -> users(id) ON DELETE CASCADE` | |
| `moderator_id` | `UUID` | `NULL, FK -> users(id) ON DELETE SET NULL` | NULL for automated rate-limit/safety triggers. |
| `action_type` | `TEXT` | `NOT NULL` `CHECK (action_type IN ('warning','cooldown_24h','discovery_restrict','session_restrict','suspend','reinstate'))` | |
| `reason` | `TEXT` | `NOT NULL` | |
| `expires_at` | `TIMESTAMPTZ` | `NULL` | For temporary restrictions/cooldowns. |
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
| **Session Metadata** | 90 days for session history | Anonymized/removed on account deletion. |
| **Safety Reports & Moderation Actions** | 365 days minimum (safety compliance) | Reporter/target PII minimized upon account deletion while preserving anonymized abuse audit signals where required. |
| **Full Account Deletion (`DELETE /api/me`)** | Immediate execution | Terminates active WebSocket sessions, cascades deletion across `users`, `profiles`, `privacy_preferences`, `user_interests`, `connections`, `blocks`, `gallery_items`, and owned `photo_assets`, and revokes auth identity. |
