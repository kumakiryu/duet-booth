# Changelog

All notable changes to **DuetBooth** will be documented in this file.

## [1.2.0 — Phase 12] — 2026-11-30 (Phase 12 — Profile Customization 2.0)

### Added
- **Phase 12 Cloud SQL PostgreSQL Schema (`src/db/schema.ts` — 30 Live Tables):**
  - Added 4 normalized customization tables with strict foreign keys, `CHECK` constraints, indexes, and cascade deletes: `profile_customizations` (theme, layout, intro style/accent, banner type/preset/private asset ID + crop bounds, `show_badges`), `profile_widgets` (curated widget type, visibility, appearance, sort order, validated JSONB config), `profile_featured_items` (`photo` or `album` pointer, audience visibility, sort order), and `profile_decorations` (curated decoration ID, `banner | header` placement, bounded `pos_x`/`pos_y`/`scale`/`rotation`/`z_index`).
  - Extended `photo_assets_category_v2_check` to allow `'profile_banner'` private assets (still zero binaries or public URLs in PostgreSQL).
- **Pure Customization Domain, Catalogs & Verifiable Badges (`src/lib/profile-customization.ts`, `src/lib/profile-customization.test.ts`):**
  - Added 8 curated themes (`Warm Studio`, `Darkroom`, `Lavender Dream`, `Soft Peach`, `Midnight`, `Minimal Editorial`, `Vintage Film`, `Pastel Scrapbook`) with safe fallbacks, 5 layout templates (`Classic`, `Editorial`, `Scrapbook`, `Gallery`, `Creator`), 4 intro styles, 5 intro accents, 8 preset banners, 8 curated widgets (rejecting raw HTML/script markup and arbitrary CSS/JS), 12 curated inline SVG decorations (`ProfileDecorationArt.tsx`, rejecting external URLs, honoring `prefers-reduced-motion`), and server-side verifiable achievement badge evaluation derived solely from real DB activity (7/7 unit tests passing).
- **Transactional Customization Repository, Private Banner Security & 6 REST Endpoints (`src/db/profile-customization-repository.ts`, `src/db/gallery-repository.ts`, `src/db/social-repository.ts`, `src/server/app.ts`):**
  - Added `GET /api/me/profile-customization`, `PUT /api/me/profile-customization`, `POST /api/me/profile-customization/banner` (multipart private upload with magic-byte + `320×120` min dimension validation and old banner cleanup), `DELETE /api/me/profile-customization/banner`, `POST /api/me/profile-customization/reset`, and `GET /api/profiles/:username/customization` (also attached to `GET /api/profiles/:username`).
  - Extended `authorizeAssetAccess` for private `profile_banner` assets and live-featured strips/albums while enforcing standing, bidirectional blocks, audience visibility, dual-capture co-participant consent, immediate removal of featured items on photo deletion, and full cascade cleanup on `DELETE /api/me`.
- **Single Shared Profile Canvas & Profile Customization Studio (`src/components/profile/ProfileCanvas.tsx`, `src/pages/ProfileCustomizePage.tsx`, `src/pages/ProfilePage.tsx`, `src/pages/SettingsPages.tsx`, `src/router/routes.ts`):**
  - Built unified `<ProfileCanvas />` shared identically between `/profile`, `/u/:username`, and live preview in `/settings/profile/customize`, including orphan-free responsive widget layouts and theme-scoped CSS variable contrast overrides for dark themes in light mode.
  - Built 3-column desktop & tabbed mobile **Profile Customization Studio** at `/settings/profile/customize` with Desktop/Mobile live viewport toggle, draggable stickers, banner crop/zoom sliders, widget reordering & visibility controls, unsaved-changes guard, and confirmed Reset to Defaults.
- **Automated Integration & Security Verification (`src/server/profile-customization.test.ts`):**
  - Added 12-part live Cloud SQL + Express security suite covering auth/18+ gating, zero fabricated badges, XSS/arbitrary theme/external sticker rejection, cross-user IDOR featured-photo rejection, audience & dual-capture consent filtering, private banner magic-byte/size/auth checks, immediate revocation on photo deletion & blocking, reset cleanup, and account deletion cascade.

### Verified
- **Automated Regression Suite:** **138/138 `node:test` tests passing across 11 suites (0 fail, 0 skipped)** across Phases 1–12.
- **Build & TypeScript Lint:** `npm run build` and `npm run lint` (`tsc --noEmit`) passed with 0 errors.
- **Authenticated Browser & Responsive QA:** Verified real authenticated Profile Customization Studio and Profile Canvas in headless Chromium across desktop (`1440×900`) and mobile (`390×844`) for both light (`Lavender Dream`) and dark (`Midnight`) profile themes with `0px` horizontal overflow; caught and fixed banner `resolveApiUrl` routing, Scrapbook/Creator orphan widget gap, sticker picker truncation, human visibility labels, and dark-theme button contrast.

---

## [1.1.0 — Phase 11] — 2026-11-30 (Phase 11 — Social Messaging System)

> *Versioning note: Phase 10 previously recorded a `[1.1.0]` entry below; Phase 11 fulfills the Phase 11 Social Messaging System target release (`v1.1.0`).*

### Added
- **Phase 11 Cloud SQL PostgreSQL Schema (`src/db/schema.ts` — 26 Live Tables):**
  - Added 6 normalized messaging tables with strict foreign keys, `CHECK` constraints, partial unique indexes, and cascade deletes: `conversations` (canonical `user_a_id < user_b_id`, unique pair index, 6 theme values), `conversation_participants` (composite PK, `unread_count >= 0`, `last_read_message_id`, `last_read_at`, `notifications_muted`, `is_hidden`, `cleared_before_at`), `message_requests` (self-request check, `<= 500` char note, 14-day TTL, partial unique pending `(sender_id, recipient_id)`), `messages` (`text | photo | system`, `<= 2000` chars, partial unique idempotency `(conversation_id, sender_id, client_idempotency_key)`, `reply_to_message_id`, `edited_at`, `deleted_for_everyone_at`, `hidden_for_user_ids`), `message_reactions` (unique `(message_id, user_id, emoji)`), and `message_attachments` (private `photo_id` / `asset_id` / `thumbnail_asset_id` pointers with `active | revoked | deleted` status — zero binaries in PostgreSQL).
  - Extended `privacy_preferences` with 5 messaging privacy columns (`show_read_receipts`, `show_typing_indicators`, `allow_message_requests`, `message_notifications_enabled`, `hide_message_previews`).
  - Extended `reports` with `conversation_id`, `message_id`, and `reports_target_type_v2_check` adding `'message'`.
- **Pure Messaging Domain Module (`src/lib/messaging.ts`, `src/lib/messaging.test.ts`):**
  - Implemented constants (`MAX_MESSAGE_LENGTH=2000`, `MAX_MESSAGE_REQUEST_LENGTH=500`, `MESSAGE_EDIT_WINDOW_MS=15m`, `MESSAGE_REQUEST_TTL_MS=14d`, `TYPING_INDICATOR_TTL_MS=5s`), 7 curated reaction emojis (`❤️ 😂 😮 😢 🔥 👍 👎`), 6 accessible `CONVERSATION_THEMES` (`warm_studio`, `darkroom`, `lavender`, `midnight`, `soft_peach`, `minimal`), canonical pair ordering, text/request/emoji/theme/idempotency validators, 15-minute edit eligibility checks, opaque base64url cursor encoding/decoding, reciprocal read-receipt & typing privacy helpers, online visibility resolver, preview masking, and reaction summarizer (9/9 unit tests passing).
- **Transactional Messaging Repository, 17 REST Endpoints & `/ws` Extensions (`src/db/messaging-repository.ts`, `src/server/app.ts`, `src/server/ws-signaling.ts`, `src/lib/session.ts`):**
  - Added 17 `/api/messages/*` REST endpoints (`summary`, `conversations` CRUD + theme/mute/hide, `messages` cursor pagination + `?after=` reconnect sync + `?search=` + send/edit/delete/reaction/read, and `requests` list/send/accept/decline/cancel) guarded by `requireAuth`, `requireAdultOnboarded`, `requireActiveUnrestricted`, and dedicated sliding-window rate limiters.
  - Extended existing authenticated `/ws` `SignalingGateway` (no Socket.IO) with `message:send`, `message:acknowledged`, `message:created`, `message:updated`, `message:deleted`, `message:reaction_updated`, `message:read`, `message:typing`, `message:typing_stopped`, `conversation:updated`, `conversation:unread_updated`, and `message_request:updated`, enforcing persistence-first delivery, idempotency protection, identity-spoof rejection, ephemeral typing privacy, and dedicated chat/typing WS rate limiters.
- **Private Photo Attachment Security & Safety Integration (`src/db/gallery-repository.ts`, `src/db/safety-repository.ts`, `src/db/repository.ts`, `src/lib/validation.ts`, `src/lib/safety.ts`):**
  - Extended `authorizeAssetAccess` to authorize active non-blocked conversation participants strictly for `asset_id` and `thumbnail_asset_id` on active, non-deleted, non-restricted `message_attachments` (never raw `source_asset_ids`).
  - Enforced `DUAL_CONSENT_REQUIRED` when attempting to share a third-party dual-capture photo in chat; immediately revoked/deleted attachments on photo deletion, message delete-for-everyone, user block, report with `alsoBlock`, or account deletion.
  - Wired contextual message reporting (`targetType: 'message'`, `conversationId`, `messageId`) and automatic pending `message_requests` cancellation on block.
- **Messaging Workspace, Navigation, Privacy Center & Social Entry Points (`src/pages/MessagesPage.tsx`, `src/components/messaging/*`, `src/components/layout/AppShell.tsx`, `src/router/routes.ts`, `src/pages/SettingsPages.tsx`, `src/pages/ConnectionsPages.tsx`, `src/pages/ProfilePage.tsx`, `src/components/social/ProfileDetailModal.tsx`):**
  - Built complete responsive `/messages` & `/messages/:conversationId` workspace (`ConversationSidebar`, `ConversationHeader`, `MessageTimeline`, `MessageComposer`, `MessageRequestPanel`, `AttachmentPickerModal` supporting My Private Gallery + direct upload, `ConversationThemePicker`, private photo lightbox & download, emoji reactions, replies, 15m inline edit, delete for me/everyone, typing indicator, reciprocal Seen receipt, search, mute, hide, and report/block modals).
  - Updated primary navigation to 8 items (`Messages` added to desktop rail & 5-column mobile bottom bar) with live WebSocket unread + pending request badge, added **Messaging Privacy** controls to Privacy Center (`/settings/privacy`), and added **Message** actions on connection cards (`ConnectionsPages.tsx`) and user profile headers (`ProfilePage.tsx`).
- **Automated Integration & Security Verification (`src/server/messaging.test.ts`, `src/router/routes.test.ts`):**
  - Added full end-to-end live Cloud SQL + Express + `/ws` test suite covering established connections, canonical pair dedup, non-connection message requests (send/accept/decline/cancel/privacy policy), real-time WS send/idempotency/ack/typing/read receipts, `?after=` missed-message sync, reactions, replies, 15m edit, delete for me/everyone, photo attachments + dual-consent guard + photo-deletion & block revocation, IDOR/18+/restriction isolation, message reporting, and rate limiting.

### Verified
- **Automated Regression Suite:** **99/99 `node:test` tests passing (0 fail, 0 skipped)** across Phases 1–11.
- **Build & TypeScript Lint:** `npm run build` and `npm run lint` (`tsc --noEmit`) passed with 0 errors.
- **Browser & Responsive QA:** Headless Chromium verified `/messages` and `/settings` across desktop (`1440×900`) and mobile (`390×844`) in Warm Studio Light and Darkroom Capture Mode with `0` console errors and `0px` horizontal overflow (catching and fixing mobile padding on the unauthenticated `/messages` AuthGate state).
- **Honest Limitations:** Live remote Supabase Storage bucket probe was not re-run in Phase 11 (`SUPABASE_SERVICE_ROLE_KEY` unset in preview container; photo attachment authorization/revocation tested with `LocalPrivateDiskStorageAdapter` + Cloud SQL); live interactive Firebase Google OAuth popup in headless Chromium and multi-node horizontal WS pub/sub scaling were not tested.

---

## [1.1.0] — 2026-11-29 (Phase 10 — Production Readiness, Random Match & Editorial Visual Overhaul)

### Added
- **Phase 10 Production Readiness & Security Hardening (`src/lib/production-readiness.ts`, `src/lib/production-readiness.test.ts`, `server.ts`, `src/server/app.ts`, `src/db/index.ts`, `render.yaml`):**
  - Added pure `evaluateProductionReadiness`, `buildSecurityHeaders` (preserving Firebase Google Sign-In popups via `Cross-Origin-Opener-Policy: same-origin-allow-popups` and iframe compatibility), `resolveRequestId`, and secret-redacting `sanitizeErrorForLog`.
  - Added `GET /api/ready` readiness probe verifying live PostgreSQL connectivity (`pingDatabase()`), storage status, signaling attachment, and non-secret configuration state.
  - Hardened `server.ts` with `trust proxy`, top-level security headers, production startup readiness summary, process-level redacted `unhandledRejection`/`uncaughtException` hooks, and graceful `SIGTERM`/`SIGINT` teardown closing WebSockets, HTTP server, and PostgreSQL pool (`closeDatabasePool()`) with a 10-second failsafe timer.
  - Added `PRODUCTION_RUNBOOK.md` covering secret rotation, migrations (`npm run db:bootstrap`), health/readiness probes, backup/retention, and Firebase Auth domain configuration.
- **Instant Random Match & Live Session Chat (`src/pages/RandomMatchPage.tsx`, `src/components/session/SessionChatPanel.tsx`, `src/lib/random-match.ts`):**
  - Added instant server-authoritative Random Match pairing over `/ws` with real-time live session chat and `Next Match` switching.

### Changed
- **Removed All AI-Generated Images (`src/pages/LandingPage.tsx`, `src/components/layout/AuthShell.tsx`):**
  - Deleted all 3 generated `.jpg` files in `src/assets/images/` and replaced them with interactive native studio visuals: a Dual Booth Viewfinder hero preview, a live Print Sheet mockup driven by the layout tabs, a clickable side-by-side Warm Studio Light / Darkroom Capture Mode comparison stage, and a minimalist architectural photostrip aside on auth screens.
- **Streamlined Copy & UX:** Simplified navigation/dashboard hierarchy and removed `"18+"` wording across user-facing screens while preserving backend safety protections.

---

## [1.0.0] — 2026-11-28 (Phase 9 — Full-System Quality Assurance & End-to-End Verification)

### Added
- **Phase 9 QA Regression & Security Integration Suite (`src/server/qa-regression.test.ts`):**
  - Added 5 live Cloud SQL PostgreSQL integration subtests covering verified-email `ADMIN_BOOTSTRAP_EMAILS` enforcement + `admin_role_bootstrapped` audit events, `POST /api/onboarding` protected-field rejection (`403 FORBIDDEN_FIELD`), malformed UUID validation (`400`/`404`, never `500`), cross-user IDOR isolation on private photos & media assets, expired signed URL rejection (`401 SIGNED_URL_EXPIRED`), gallery list `moderationStatus` projection, concurrent duplicate connection-request race safety, honest `202` partial-failure reporting & `photo_cleanup_jobs` recovery on `DELETE /api/me`, and fail-closed `503 STORAGE_NOT_CONFIGURED` behavior.
- **Security & QA Walkthrough (`walkthrough.md`):** Documented security audit findings, fixes applied, and automated verification proof.

### Fixed
- **Admin Bootstrap Hardening (`server.ts`, `src/server/middleware/auth.ts`, `src/server/ws-signaling.ts`, `src/db/repository.ts`):** Propagated Firebase `email_verified === true` through HTTP and WebSocket auth, rejected incomplete WS tokens lacking email claims, enforced verified-email requirement before `ADMIN_BOOTSTRAP_EMAILS` role promotion using `parseBootstrapAdminEmails`, preserved existing staff roles, and recorded sanitized `admin_role_bootstrapped` audit events.
- **API Route & Input Hardening (`src/server/app.ts`):** Added `ONBOARDING_FORBIDDEN_FIELDS` guard + audit logging on `POST /api/onboarding`, strict UUID validation (`400 INVALID_USER_ID`) + `blockRateLimiter` on `DELETE /api/me/blocks/:blockedUserId`, `accountMutationRateLimiter` on `PUT /api/me/interests`, and unified `evaluateAccountStanding` checks on `GET /api/media/:assetId/signed`.
- **Honest Account-Deletion Partial Failure Handling (`src/server/app.ts`, `src/pages/SettingsPages.tsx`):** `DELETE /api/me` now returns HTTP `202` with `partialFailure`, `authIdentityDeleted`, `cleanupPending`, and non-sensitive `warnings` (plus `account_delete_partial_failure` audit event) instead of silently returning `200`, and `SettingsPages.tsx` displays an explicit warning toast when cleanup is partial.
- **Gallery Moderation Visibility & Upload Reliability (`src/db/gallery-repository.ts`, `src/pages/GalleryPage.tsx`, `src/lib/gallery-client.ts`):** Projected `moderationStatus` and `moderationReason` onto `GET /api/photos` list items, displayed moderation restriction status directly on gallery grid cards, and configured a `60_000ms` XHR timeout on multipart uploads so stalled transfers trigger clean idempotent retry.
- **Accessibility, Mobile Focus & UI Copy Polish (`src/components/ui/Modal.tsx`, `src/components/layout/AppShell.tsx`, `src/pages/HomePage.tsx`, `src/pages/ProfilePage.tsx`, `src/pages/SettingsPages.tsx`, `src/components/studio/ExportPreviewModal.tsx`):** Replaced static modal ARIA IDs with `useId()`, added keyboard `Tab`/`Shift+Tab` focus trapping and mobile-safe `max-h-[90vh]` scroll containment to `Modal`, added focus management and body scroll lock to the mobile navigation drawer in `AppShell`, and removed stale internal "Phase 7" / "Phase 8" copy from user-facing UI screens.
- **Cloud SQL Hygiene:** Removed 3 leftover `completed` `local_private` test rows from `photo_cleanup_jobs` and verified 0 leftover test rows across all 20 tables.

### Verified
- **Automated Tests:** 90/90 `node:test` tests passing across 11 suites (`0` failed, `0` skipped).
- **Build, Lint & Bundle Audit:** `npm run build` and `npm run lint` (`tsc --noEmit`) passed with 0 errors; `dist/` verified free of server secrets and `@supabase/supabase-js`.
- **Browser & Responsive QA:** Headless Chromium verified desktop (`1440×900`), tablet (`768×1024`), and mobile (`390×844`) across Warm Studio Light and Darkroom Capture Mode with `0` console errors and `0px` horizontal overflow.
- **Honest Limitations:** Live remote Supabase Storage bucket probe (`duet-booth`, `hxfccpadsbunynignbwn`) remains **BLOCKED** pending `SUPABASE_SERVICE_ROLE_KEY` (and `MEDIA_STORAGE_PROVIDER`/`SUPABASE_URL`/`SUPABASE_STORAGE_BUCKET`) in the server environment; physical webcam/microphone hardware is **NOT TESTED** in the headless Linux container.

---

## [0.9.0] — 2026-11-28 (Phase 8 — Safety, Moderation & Trust Systems Completion)

### Added
- **Phase 8 Cloud SQL PostgreSQL Schema (`src/db/schema.ts` — 20 Live Tables):**
  - Upgraded `users` with `restriction_reason`, `restriction_expires_at`, `warning_count` (`>= 0`), and `users_account_status_v2_check` (`active | restricted | suspended | disabled | deleted`).
  - Upgraded `photos` with `moderation_status` (`active | restricted`), `moderation_reason`, `moderated_at`, `moderated_by_user_id`, index `photos_moderation_status_idx`, and check `photos_moderation_status_check`.
  - Upgraded `reports` with `target_type`, `session_id`, `photo_id`, `share_id`, `resolution_notes`, `reviewed_by_user_id`, `reviewed_at`, `updated_at`, `privacy_violation` category (`reports_category_v2_check`), `needs_more_review` status (`reports_status_v2_check`), and queue/duplicate indexes.
  - Added `moderation_actions` (immutable enforcement log covering all 11 staff action types with mandatory non-empty `reason`) and `safety_audit_events` (server-timestamped security & moderation audit trail with sanitized JSONB metadata and zero secrets/PII).
- **Pure Safety, Moderation RBAC & Audit Domain Module (`src/lib/safety.ts`, `src/lib/safety.test.ts`):**
  - Deterministic report input validation, duplicate open-report & cooldown detection, account standing & timed-restriction auto-expiry evaluation (`evaluateAccountStanding`), strict moderation RBAC matrix (`evaluateModerationPermission` blocking ordinary members, self-moderation, admin targeting, and non-admin permanent account disabling), action/status derivation, sensitive-key/signed-URL audit metadata sanitization (`sanitizeAuditMetadata`), and server-only `ADMIN_BOOTSTRAP_EMAILS` parser.
- **Backend Safety Repository, RBAC Middleware & Rate Limiting (`src/db/safety-repository.ts`, `src/server/middleware/auth.ts`, `src/server/ws-signaling.ts`, `src/server/app.ts`):**
  - Added `requireActiveUnrestricted` (blocks `restricted` accounts from discovery, requests, sessions, uploads, and sharing while permitting standing view & account deletion) and `requireModeratorOrAdmin` (strictly reads PostgreSQL `users.role` and audits denied attempts).
  - Added `GET /api/reports/mine` (strictly reporter-scoped, zero internal notes or PII) and upgraded `POST /api/reports` with evidence ownership validation (`403 INVALID_EVIDENCE_REFERENCE`), duplicate guard (`409 DUPLICATE_REPORT`), and atomic peer-scoped `alsoBlock`.
  - Added 5 restricted staff endpoints (`GET /api/moderation/reports`, `GET /api/moderation/reports/:reportId`, `POST /api/moderation/reports/:reportId/actions`, `GET /api/moderation/reports/:reportId/media/:assetId`, `GET /api/moderation/audit-events`) with `Cache-Control: private, no-store`, report-scoped audited private media inspection, transactional media/account enforcement, immediate WebSocket `4003` disconnect (`disconnectRestrictedUser`), and active signed-URL invalidation for restricted media.
  - Expanded sliding-window rate limiters across reports, connection requests, discovery, blocks, account mutations, moderation actions, and non-heartbeat WebSocket signaling messages (`WS_RATE_LIMITED`).
  - Re-verified active 18+ standing inside `joinSessionAsParticipant`, `verifySignalingAuthorization`, and `authorizeAssetAccess`.
- **Frontend Safety Center, Contextual Evidence Reporting & Staff Moderation Workspace:**
  - Upgraded `SafetyCenterPage` (`src/pages/SettingsPages.tsx`) with live Account Standing card, confidential report submission form, reporter-scoped My Submitted Reports history, Privacy Center link, and staff-only Moderation Workspace shortcut.
  - Extended `ReportUserModal` (`src/components/social/ProfileDetailModal.tsx`), `SessionPage.tsx` (auto-attaches `targetType="session"` + `sessionId`), and `PhotoDetailModal.tsx` (restricted-media notice + "Report Shared Photo" auto-attaching `targetType="shared_media"`, `photoId`, `shareId`).
  - Created restricted `ModerationPage.tsx` (`/moderation`, guarded by `ModerationRestrictedGate` and server-side `requireModeratorOrAdmin`, conditional staff link in `AppShell.tsx` without altering the 7-item `PRIMARY_NAV_ITEMS`) with queue counts/filters, case dossier inspector, audited private media preview (Blob URL revoked on cleanup), confirmation modal for consequential enforcement, action history timeline, and Security Audit Log tab.
- **Automated & Browser Verification (`src/lib/safety.test.ts`, `src/server/safety.test.ts`):**
  - Added 7 pure Phase 8 unit tests and 11 live Cloud SQL HTTP/WS security & moderation integration subtests (84/84 total Phases 1–8 tests passing, 0 failures) plus desktop (`1440×900`) and mobile (`390×844`) Light & Darkroom Chromium verification with 0 console errors.

### Fixed
- **Peer-Scoped `alsoBlock` Session Termination (`src/server/app.ts`):** Fixed `POST /api/reports` (`alsoBlock: true`) to terminate active sessions strictly between the reporter and `result.reportedUserId` rather than terminating unrelated sessions.
- **Mobile Sub-Navigation Tab Fit (`src/components/layout/PageHeader.tsx`):** Tightened mobile subNav spacing (`gap-4 sm:gap-6`, `text-[13px] sm:text-sm`) so all 3 Settings/Safety tabs render cleanly at `390px` viewport width without right-edge text clipping.

### Changed
- Documented server-only `ADMIN_BOOTSTRAP_EMAILS=` in `/.env.example`; updated `src/pages/HomePage.tsx` and all 7 governance documents to version `0.9.0` (Phase 8 Complete & Verified; Awaiting Phase 9 Authorization).

---

## [0.8.0] — 2026-11-28 (Phase 7 — Private Photo Gallery & Supabase Storage Integration)

### Added
- **Phase 7 Cloud SQL PostgreSQL Schema (`src/db/schema.ts`):** Deployed `photo_assets` (opaque private object keys `private/v1/<ownerHash16>/<yyyy>/<mm>/<category>_<rand32>.<ext>`, SHA-256 digests, magic-byte MIME & `16–8192px` dimension checks, `<= 10 MB` cap, `storage_provider IN ('supabase','gcs','local_private')`, zero binary blobs or signed URLs in PostgreSQL), `photos` (private-by-default ownership, `edit_recipe` JSONB, `source_asset_ids`, collection/favorite indexing, partial unique `(owner_user_id, idempotency_key)`, retention `expires_at`, deletion lifecycle), `photo_shares` (explicit consent-gated sharing lifecycle), `photo_consents` (explicit save & share consent audit log), and `photo_cleanup_jobs` (durable rollback/deletion retry queue) to Cloud SQL (`ai-studio-fe770920`, `asia-southeast1`). Cloud SQL remains the sole relational database.
- **Swappable Private Object Storage Layer (`src/server/storage/*`):**
  - `SupabaseMediaStorageAdapter` (`supabase-adapter.ts`): Server-side-only `@supabase/supabase-js` integration configured for project `hxfccpadsbunynignbwn` (`https://hxfccpadsbunynignbwn.supabase.co`) and existing private bucket `duet-booth`. Implements `verifyBucketPrivacy()` (fails closed if bucket is missing or `public === true` with Supabase Dashboard remediation), safe retries on transient `408`/`429`/`5xx` errors (no retries on `4xx`), idempotent `upsert: true` writes, post-upload existence/size verification with automatic rollback, authenticated downloads, head metadata (`.info()` + `.list()` fallback), deletes, and short-lived (`30–900s`) signed URL generation without ever logging secrets or URLs.
  - `GcsMediaStorageAdapter` (`gcs-adapter.ts`) and dev-only path-confined `LocalPrivateDiskStorageAdapter` (`local-private-adapter.ts`).
  - `validateStorageStartupConfig` & `createMediaStorageAdapter` (`index.ts`): Fail-closed startup config validation (`UnconfiguredMediaStorageAdapter` when required env vars are missing; never silently uses local disk in production).
- **Gallery Domain Validation, Multipart Parser & Repository (`src/lib/gallery.ts`, `src/server/multipart.ts`, `src/db/gallery-repository.ts`):**
  - Pure magic-byte + intrinsic dimension validator (`PNG`/`JPEG`/`WebP` only), unpredictable hashed-owner storage key generator/validator, TTL clamping (`30–900s`), HMAC-SHA256 fallback signed read tokens, metadata/recipe/note validators, keyset cursor pagination, retention expiry calculation, and access/share/deletion transition evaluators.
  - Bounded streaming `readMultipartRequest` rejecting oversized uploads (`413`) before buffering unbounded data.
  - Transactional Cloud SQL `gallery-repository.ts` with idempotent uploads, atomic object rollback on DB/verification failure, HTTP `502 STORAGE_UNAVAILABLE` / `503 STORAGE_NOT_CONFIGURED` / `404 MEDIA_OBJECT_NOT_FOUND` mapping, mutual & dual co-participant share consent transitions, durable `photo_cleanup_jobs` retry processor (`processPendingCleanupJobs`), instant share revocation on block/report, and account-deletion media purge (`purgeUserMediaForAccountDeletion`).
- **Phase 7 REST APIs & Safety Hooks (`src/server/app.ts`, `server.ts`):** Added `GET /api/gallery/storage-status`, `POST /api/photos`, `GET /api/photos`, `GET/PATCH/DELETE /api/photos/:photoId`, `POST /api/photos/:photoId/shares`, `GET /api/photo-shares`, `POST /api/photo-shares/:shareId/{respond,revoke}`, `DELETE /api/photo-shares/:shareId/reference`, `GET /api/media/:assetId`, `POST /api/media/:assetId/signed-url`, and `GET /api/media/:assetId/signed`. Wired instant share revocation into `POST /api/blocks` and `POST /api/reports` (`alsoBlock: true`), and private media purge into `DELETE /api/me`.
- **Private Photo Gallery & Save/Share UI (`src/lib/gallery-client.ts`, `src/components/gallery/*`, `src/pages/GalleryPage.tsx`):**
  - `AuthenticatedMediaImage` (Bearer fetch → ObjectURL with automatic cleanup), `SaveToGalleryModal` (title, caption, collection, explicit save consent, XHR upload progress, idempotent retry, transparent storage setup guidance), `SharePhotoModal` (accepted connections picker, dual-consent notice), `PhotoDetailModal` (lightbox, favorite toggle, inline metadata editor, authenticated download, Re-open in Studio, Share, instant Revoke + honest disclaimer, confirmed permanent Delete handling `202 cleanupPending`), `SharedAndConsentsView` (pending consent approve/decline + Shared With Me + Remove from Shared View), and 5-tab `GalleryPage` (`All Private`, `Saved Sessions`, `Favorites`, `Shared With Me`, `Consent Requests`).
  - Wired **Save to Gallery** in Dual Photobooth (`SessionPage.tsx` / `PhotoboothCapturePanel.tsx`), Solo Photobooth (`PhotoboothPages.tsx`), and Creative Studio (`StudioPage.tsx`), plus non-destructive UUID Gallery photo re-hydration in `StudioPage.tsx`.
- **Automated & Browser Verification (`src/lib/gallery.test.ts`, `src/server/gallery.test.ts`):** Added 8 Phase 7 unit & `SupabaseMediaStorageAdapter` tests plus a full-lifecycle live Cloud SQL HTTP integration suite (65/65 total Phase 1–7 automated tests passing), `bun audit` (0 vulnerabilities in `@supabase/supabase-js`), client-bundle secret isolation verification, and desktop/mobile Chromium verification with 0 console errors.

### Changed
- Installed `@supabase/supabase-js` (server-side only); updated `/.env.example` with Supabase Storage (`duet-booth`, `hxfccpadsbunynignbwn`) and media limits; updated `src/pages/HomePage.tsx` and all 7 governance documents to version `0.8.0` (Phase 7 Complete & Verified; Awaiting Phase 8 Authorization).

---

## [0.7.0] — 2026-11-27 (Phase 6 — Creative Studio: Non-Destructive Photo Editing & Export Preview)

### Added
- **Non-Destructive Creative Studio Engine (`src/lib/studio/*`):**
  - `types.ts`: Full TypeScript schema for serializable `StudioEditRecipe` (version 1), 10 `FilterPresetId` values, 8 `AdjustmentValues`, 8 `FrameStyleId` values, normalized `CropTransform` (global + per-slot), z-ordered `StickerLayer` & `TextLayer` overlays (with date-stamp metadata), `StudioSessionPayload`, `ExportOptions`/`ExportResult`, and generic `HistoryState<T>`.
  - `filters.ts`: Authoritative registry of 10 distinct color filter presets (`Original`, `Warm Film`, `Soft Matte`, `Classic Monochrome`, `Cool Studio`, `Golden Hour`, `Vintage Fade`, `High Contrast`, `Soft Glow`, `Cinematic`) + `validateFilterRegistry()` + 8 real-time adjustment slider definitions (`Exposure`, `Brightness`, `Contrast`, `Highlights`, `Shadows`, `Saturation`, `Temperature`, `Tint`).
  - `frames.ts`: 8 proportional Canvas-rendered frame & border styles (`Clean Studio`, `Paper Matte`, `Darkroom Mount`, `Instant Print`, `35mm Film Strip` with authentic sprocket perforations, `Editorial Rule`, `Terracotta Blush`, `Sage Archival`) + configurable border thickness (`0–40`) and optional caption rendering.
  - `stickers.ts`: 12 original Canvas-drawn vector artwork stickers (`Studio & Film`, `Sparks & Shapes`, `Tape & Stamps`) + 16 curated Unicode emoji (`Mood & Emoji`), 4 Studio font families (`Outfit Display`, `Plus Jakarta`, `JetBrains Mono`, `Editorial Serif`), 8 color swatches, and 5 `DATE_STAMP_FORMATS` with deterministic `formatDateStamp()`.
  - `pixel-processor.ts`: Pure, DOM-free deterministic RGBA pixel pipeline (`applyColorAndFilterPipeline`) applying all 8 real-time adjustments and 10 filter presets with smooth intensity blending (`0–100%`), vignette, soft-glow lift, and deterministic seeded film grain.
  - `history.ts`: Pure immutable 50-step (`>= 30`) Undo/Redo history manager (`pushHistoryState`, `undoHistory`, `redoHistory`, `replacePresentWithoutHistory`, `commitDraggedState` for single-entry slider/layer drag coalescing, and `resetHistoryToBaseline`).
  - `recipe.ts`: Pure non-destructive recipe operations including clamped crop/aspect-ratio presets (`Original`, `Free`, `1:1`, `4:5`, `4:3`, `16:9`), 90° CW/CCW rotation, full overlay CRUD/duplication/z-reordering, and `switchStudioLayout()` across all 8 Phase 5 layouts without deleting original captured frames.
  - `renderer.ts`: Unified `StudioCanvasRenderer` caching decoded immutable source Blobs and rendering identically at fast preview resolution (`maxDimension: 780`, rAF-coalesced) and exact full export resolution (`PNG`, `JPEG`, `WebP` with quality control, byte size, pixel dimensions, and clean Object URL disposal).
  - `handoff-store.ts`: Temporary in-memory `StudioHandoffStore` passing immutable Phase 5 captured `Blob`s cleanly across route transitions (isolated from Phase 5 `PhotoResourceRegistry.revokeAll()`), plus real local photo upload (`1–6` PNG/JPEG/WebP files) and transparent local sample contact sheet generator for direct `/studio/preview` inspection.
- **Creative Studio UI & Phase 5 Integration (`src/components/studio/*`, `src/pages/StudioPage.tsx`):**
  - `StudioPage.tsx`: Complete editorial editing workspace with top action bar (Back to Booth, Undo/Redo with step depth + `Ctrl/Cmd+Z` / `Ctrl/Cmd+Shift+Z` shortcuts, confirmed Reset All, Replace Photos, Light/Darkroom toggle, Export Preview) and honest empty-state launcher when opened without an active capture handoff.
  - `StudioCanvasStage.tsx`: Dominant live preview canvas with interactive drag/move, corner resize, top rotation handle, quick delete, centered multi-line text alignment bounds, and interactive rule-of-thirds composition crop overlay.
  - `StudioToolPanels.tsx` & `VectorStickerThumb.tsx`: Touch-friendly 7-tab inspector (`Filters`, `Adjust`, `Frames`, `Stickers`, `Text`, `Crop`, `Layout`) with accessible sliders, z-ordered overlay list, and 1:1 Canvas vector sticker thumbnails.
  - `ExportPreviewModal.tsx`: Real full-resolution export preview showing actual rendered `PNG`/`JPEG`/`WebP` image, exact output dimensions, real byte size, quality slider, filename editor, and local browser download.
  - Wired **"Open in Photo Editor"** handoff CTA inside `PhotoboothCapturePanel.tsx`, `PhotoboothPages.tsx` (Solo Live Booth), and `SessionPage.tsx` (Dual WebRTC Session).
- **Automated & Chromium Verification (`src/lib/studio/studio.test.ts`):** Added 8 Phase 6 unit tests (56/56 total Phase 1–6 tests passing) plus end-to-end Chromium verification from fake-device Solo Booth capture through handoff, all 10 filters, all 8 sliders, frames, stickers, text/date stamps, crop/rotate, layout switching, undo/redo, reset, full-res PNG/JPEG/WebP exports, and desktop/mobile Light & Darkroom visual checks.

### Fixed
- **React 19 `<StrictMode>` Photobooth Lifecycle:** Added `CameraDeviceManager.stopDeviceMonitoring()` and updated `PhotoboothPages.tsx` & `SessionPage.tsx` cleanup hooks so React 19 dev double-mount cleanly releases hardware/listeners/timers without permanently setting `disposed = true` on ref-held `CameraDeviceManager` and `SyncCaptureCoordinator` instances.

### Changed
- Updated `src/pages/HomePage.tsx` and all 7 governance documents to version `0.7.0` (Phase 6 Complete & Verified; Awaiting Phase 7 Authorization).

---

## [0.6.0] — 2026-11-27 (Phase 5 — Digital Photobooth Engine)

### Added
- **Modular Digital Photobooth Engine (`src/lib/photobooth/*`):**
  - `types.ts`: Full TypeScript domain contracts for the 12-state capture lifecycle, 10 participant readiness statuses, `0s`/`3s`/`5s`/`10s` countdown presets, 8 layouts, clock sync estimates, captured frames, shot slots, pending invites/retakes, and composition outputs.
  - `layouts.ts`: Authoritative 8-layout registry (`classic_vertical_strip`, `two_photo_horizontal`, `three_photo_vertical`, `four_photo_grid`, `four_photo_vertical_strip` [default], `asymmetric_editorial`, `two_column_collage`, `premium_six_story`) plus `validateLayoutRegistry()`, driving both UI schematics and offscreen Canvas composition.
  - `state-machine.ts`: Pure 12-state transition validator (`evaluateCaptureTransition`), `isCaptureSequenceInProgress`, and `isCaptureTerminalOrAborted`.
  - `protocol.ts`: Strict schema-validated `CaptureMessageProtocol` (`CAPTURE_PROTOCOL_VERSION = 1`, `MAX_CAPTURE_DC_BYTES = 16 KB`) for all 10 `capture:*` DataChannel control envelopes with cross-session rejection and zero image-binary transmission.
  - `clock-sync.ts`: 4-timestamp NTP-style `computeClockSample` & `ClockOffsetEstimator` (9-sample rolling window, lowest-60% RTT outlier filter, median offset & uncertainty bound, explicit `250ms` `evaluateSyncDeviation` check).
  - `scheduler.ts`: `CaptureScheduler` with `450ms` lead time for `0s` instant mode, `350ms` delivery buffer for `3s`/`5s`/`10s` countdowns, no-early-fire precision re-arming, `(sequenceId, shotId, attempt)` deduplication, stale target rejection (`> 3000ms`), `visibilitychange` throttling tracking, and guaranteed timer cleanup.
  - `camera-manager.ts`: `CameraDeviceManager` wrapping Phase 4's `LocalMediaController` for device enumeration, camera selection without auto-activating while OFF, clean live camera switching without disturbing microphone tracks, `devicechange` hot-plug/unplug handling, and disposal.
  - `photo-capture.ts`: `PhotoResourceRegistry` (Blob Object URL tracking & `revokeAll()`), `validateVideoReadiness`, and `PhotoCaptureService` (`HTMLVideoElement → offscreen Canvas → Blob + ObjectURL` with immediate canvas dimension zeroing).
  - `composition.ts`: Pure `computeCoverCropRect`, `buildCompositionPlan`, and `PhotoCompositionService` composing all 8 layouts with aspect-preserving cover crop, dual side-by-side seam when peer video is live, local-only framing when peer camera is off, and graceful missing-slot placeholders.
  - `sync-coordinator.ts`: `SyncCaptureCoordinator` supporting both `dual` (over `duetbooth-control` `RTCDataChannel`) and `solo` modes: NTP clock calibration, Prepare/Accept/Decline flow, explicit mutual readiness gate separate from session/camera consent, coordinated multi-shot scheduling, shot acknowledgments & timeout protection, synchronized individual retakes (accept/decline, attempt increment, old ObjectURL revocation), restart, cancel, bounded duplicate `msgId` rejection, stale `sequenceId` rejection, and immediate abort/cleanup on disconnect, DataChannel drop, camera loss, or session termination.
- **Photobooth UI & Session Integration (`src/components/photobooth/*`, `src/pages/SessionPage.tsx`, `src/pages/PhotoboothPages.tsx`):**
  - `LayoutPreviewGraphic.tsx`: Architectural SVG layout schematics driven directly by `PHOTOBOOTH_LAYOUTS` using theme-aware `--color-*` tokens for Warm Studio Light and Darkroom Capture Mode.
  - `PhotoboothCapturePanel.tsx`: Reusable capture studio exposing 3 capture dimensions (complementing Phase 4's 4 dimensions = 7 distinct dimensions), clock sync readout, 8-layout picker, `0s`/`3s`/`5s`/`10s` selector, Prepare/Accept/Decline + explicit `I'm Ready to Capture` gate, live countdown banner, per-shot review distinguishing Local Capture vs. Remote Stream Preview vs. Final Layout Composition, synchronized Retake/Confirm/Restart/Cancel controls, and temporary in-session notice.
  - Integrated `CameraDeviceManager`, camera device switcher, mirror toggle, live countdown & shutter flash overlay, `SyncCaptureCoordinator`, and full track/ObjectURL teardown into `SessionPage.tsx`.
  - Built real `/booth` (8-layout showcase + Dual/Solo launchers), `/booth/setup` (pre-flight camera check, device switcher, `480p`/`720p`/`1080p`, mirror toggle, zero auto-activation), and `/booth/live/:id?` (redirects active session UUIDs to `/session/:id` or runs Solo Local Photobooth).
- **Automated & Two-Browser Verification (`src/lib/photobooth/photobooth.test.ts`):** Added 15 Phase 5 unit and paired-channel integration tests (48/48 total Phase 1–5 tests passing) plus real two-browser-context Chromium WebRTC + synthetic fake-device capture, composition, synchronized retake, teardown, and desktop/mobile Light & Darkroom visual checks.

### Changed
- Extended `src/lib/media-permissions.ts` (`deviceId` selection, `track.onended`, `OverconstrainedError`, `activeVideoDeviceId` tracking) and `src/lib/webrtc-manager.ts` (`sendDataChannelMessage`, `onDataChannelStateChange`, `getDataChannelState`) with 100% Phase 4 backwards compatibility.
- Updated `src/pages/HomePage.tsx` and all 7 governance documents to version `0.6.0` (Phase 5 Complete & Verified; Awaiting Phase 6 Authorization).

---

## [0.5.0] — 2026-11-27 (Phase 4 — Real-Time Sessions & WebRTC Transport)

### Added
- **Phase 4 Cloud SQL Schema (`src/db/schema.ts`):** Added `sessions` (13 cols, 9 lifecycle states, canonical pair ordering `CHECK (user_a_id < user_b_id)`, partial unique index preventing duplicate active sessions per pair, invite/session TTL timestamps), `session_invitations` (9 cols, self-invite `CHECK`, 160-char note limit, 60s expiration), `session_participants` (12 cols, explicit `media_consent_granted` + DB-level `CHECK ((camera_enabled = false AND mic_enabled = false) OR media_consent_granted = true)`), and `session_events` (8 cols audit trail), all with `ON DELETE CASCADE` to `users(id)`. Deployed live to Cloud SQL (`ai-studio-fe770920`, `asia-southeast1`).
- **Pure Session Lifecycle, Signaling Validation & TURN Engine (`src/lib/session.ts`):** Implemented the 9-state `evaluateSessionTransition` matrix (`invitation_pending`, `invitation_accepted`, `ready`, `connecting`, `connected`, `reconnecting`, `ended`, `failed`, `expired`), `canRelayWebRtcInState`, `SlidingWindowRateLimiter`, strict `parseClientWsMessage` (blocks identity-spoofing keys and enforces 64 KB payload ceiling), HTTP Upgrade `isAllowedWsOrigin`, and RFC 8489 HMAC-SHA1 ephemeral TURN credential generator (`buildIceConfiguration`).
- **Explicit Hardware Permission Controller (`src/lib/media-permissions.ts`):** Built `LocalMediaController` enforcing default-off camera and microphone, zero automatic activation, separate camera and microphone explicit opt-in, actionable permission-denial recovery guidance, and immediate synchronous `track.stop()` cleanup.
- **Transactional Session Repository (`src/db/session-repository.ts`):** Built PostgreSQL transactional lifecycle mutations with canonical pair advisory locking (`pg_advisory_xact_lock`), automatic 60s invite TTL and 60m session TTL expiration sweeps, mutual consent verification, `verifySignalingAuthorization`, and `terminateActiveSessionsBetweenUsers` for instant safety kill-switch enforcement.
- **Authenticated WebSocket Signaling Server (`src/server/ws-signaling.ts`, `server.ts`):** Upgraded `server.ts` to `http.createServer(app)` with `SignalingGateway` (`ws` `noServer: true`, `maxPayload: 64 KB`) mounted on `/ws`. Enforces HTTP upgrade `Origin` validation, 5-second first-frame `{ type: 'auth', token }` Firebase ID token verification (never via URL query string), active 18+ onboarded verification, duplicate-socket supersede (`4009 SUPERSEDED_CONNECTION`), protocol ping/pong + application heartbeat RTT, 15-second reconnect grace timer, mutual-consent-gated SDP/ICE relay with server-attached `fromUserId`, periodic TTL expiration sweep, and graceful `SIGTERM`/`SIGINT` shutdown.
- **Phase 4 REST APIs & Safety Kill-Switch (`src/server/app.ts`):** Added `GET /api/sessions`, `POST /api/sessions/invitations` (rate-limited with `429`), `GET /api/sessions/:sessionId`, `POST /api/sessions/:sessionId/{accept,reject,cancel,join,terminate}`, `PATCH /api/sessions/:sessionId/media-consent`, and `GET /api/sessions/:sessionId/ice-config` (`Cache-Control: private, no-store`, never exposing shared secrets). Wired `POST /api/blocks`, `POST /api/reports` (with `alsoBlock`), and `DELETE /api/me` to immediately terminate active sessions and push `session:terminated` over `/ws`.
- **Real-Time Browser Transport & Session UI (`src/lib/signaling-client.ts`, `src/lib/webrtc-manager.ts`, `src/components/session/*`, `src/pages/SessionPage.tsx`):**
  - `SignalingProvider` + `SignalingClient`: Single authenticated WebSocket connection per browser tab (preventing self-supersede conflicts), exponential-backoff reconnect, room re-sync, and heartbeat RTT.
  - `WebRTCPeerManager`: Glare-free Perfect Negotiation (`polite = localUserId < remoteUserId`), `duetbooth-control` DataChannel so real ICE+DTLS+SCTP establishes even with camera/mic OFF, dynamic `setVideoTrack`/`setAudioTrack` renegotiation, automatic ICE restart recovery, and live 2-second `pc.getStats()` diagnostics.
  - `SessionPage`, `SessionInviteModal`, `IncomingInviteBanner`: Complete Sessions Hub (`/session/preview`) and Active Session Room (`/session/:id`) with distinct 4-dimension status strip (**Session Connection**, **Camera Permission**, **Microphone Permission**, **Media Transport**), early SDP/ICE signal buffering (`pendingSignalsRef`), separate explicit camera/mic toggles, zero fake video streams, `pagehide` keepalive termination, Leave Session, and Report & Block kill-switch.
- **Automated & Two-Browser WebRTC Verification (`src/lib/session.test.ts`, `src/lib/media-permissions.test.ts`, `src/server/session.test.ts`):** Added 5 session unit tests, 3 media-permission unit tests, and an exhaustive live Cloud SQL + live `/ws` integration suite (33/33 total automated tests passing), plus real two-browser-context Chromium WebRTC end-to-end verification covering `srflx↔srflx` ICE, DTLS, SCTP DataChannel messaging, dynamic live video track renegotiation, synchronous `track.stop()`, and live block kill-switch termination.

### Changed
- Installed `ws` and `@types/ws`; updated `/.env.example` with server-only STUN/TURN and `WS_ALLOWED_ORIGINS` variables; added `camera` and `microphone` frame permissions to `/metadata.json`.
- Wired "Start Session" launch on mutual connection cards in `src/pages/ConnectionsPages.tsx`, mounted `SignalingProvider` and `IncomingInviteBanner` in `src/components/layout/AppShell.tsx`, and updated `src/pages/HomePage.tsx`.
- Updated all 7 governance documents to version `0.5.0` (Phase 4 Complete & Verified; Awaiting Phase 5 Authorization).

---

## [0.4.0] — 2026-11-26 (Phase 3 — Social Discovery & Mutual Connections)

### Added
- **Phase 3 Cloud SQL Schema (`src/db/schema.ts`):** Added `connection_requests` (self-request `CHECK`, status enum, 200-char intro note `CHECK`, 14-day `expires_at`, partial unique pending index on `(sender_id, recipient_id) WHERE status = 'pending'`), `connections` (canonical `CHECK (user_a_id < user_b_id)`, unique pair index, per-user favorite flags), and `reports` (7 safety categories, 1000-char details `CHECK`), all with `ON DELETE CASCADE` to `users(id)`. Deployed live via Cloud SQL schema migration.
- **Pure Discovery & Lifecycle Engine (`src/lib/discovery.ts`):** Implemented transparent deterministic compatibility scoring (65% shared interests Jaccard + 20% shared booth modes Jaccard + 15% connection intent alignment), deterministic multi-key sorting, opaque base64url keyset cursor pagination, canonical pair ordering, strict request state-transition evaluator, and request/block/report payload validators.
- **Transactional Social Repository (`src/db/social-repository.ts`):** Built race-safe PostgreSQL transactions using canonical pair advisory locks (`pg_advisory_xact_lock`), automatic 14-day stale request expiration, atomic simultaneous-request mutual auto-connect, visibility-aware & block-aware discovery/profile queries, favorite pinning, block-independent connection removal, atomic bidirectional block-and-sever (`blockUserAccount`), and categorized safety reporting with optional atomic block (`createSafetyReport`).
- **Protected Phase 3 REST APIs (`src/server/app.ts`):** Added `GET /api/discover`, `GET/POST /api/connection-requests`, `POST /api/connection-requests/:requestId/{accept,decline,cancel}`, `GET /api/connections`, `PATCH /api/connections/:connectionId/favorite`, `DELETE /api/connections/:connectionId`, `POST /api/blocks`, `POST /api/reports`, and upgraded `GET /api/profiles/:username` with live relationship and compatibility context. All social endpoints require verified Firebase Auth + active 18+ onboarded status.
- **Live Discovery & Connections UI (`src/pages/DiscoverPage.tsx`, `src/pages/ConnectionsPages.tsx`, `src/components/social/*`):** Built editorial Discovery feed with search, 7 live interest category tabs matching the database catalog, booth mode & intent filters, `Shared sparks only` filter, cursor Load More pagination, `ProfileDetailModal`, `SendRequestModal`, `BlockUserModal`, `ReportUserModal`, live `My Connections` (search, All/Favorites tabs, pin/unpin, remove with confirmation), and `Connection Requests` inbox (incoming/outgoing tabs, intro notes, expiration dates, accept/decline/cancel).
- **Automated Tests (`src/lib/discovery.test.ts`, `src/server/social.test.ts`):** Added 5 pure unit tests and a comprehensive live Cloud SQL PostgreSQL integration suite covering all 11 Phase 3 verification scenarios (24/24 total automated tests passing).

### Changed
- Updated `src/pages/HomePage.tsx` module hub cards and status notice to reflect Phase 3 live status.
- Updated all 7 governance documents to version `0.4.0` (Phase 3 Complete; Awaiting Phase 4 Authorization).

---

## [0.3.0] — 2026-11-26 (Phase 2 — Authentication, Onboarding, Profiles & Cloud SQL Persistence)

### Added
- **Cloud SQL PostgreSQL & Drizzle ORM (`src/db/*`):** Provisioned Cloud SQL PostgreSQL instance (`ai-studio-fe770920`, `asia-southeast1`), configured `drizzle.config.ts`, lazy `pg.Pool` (`src/db/index.ts`), and normalized Phase 2 schema (`users`, `profiles`, `interests`, `user_interests`, `privacy_preferences`, `blocks`) with `CHECK` constraints, unique indexes, and `ON DELETE CASCADE`. Seeded 24 curated interests across 6 categories.
- **Unified Express + Vite Server (`server.ts`, `src/server/*`):** Built `/api/*` REST backend with `firebase-admin` server-side ID token verification (`createRequireAuth`), adult onboarding guard (`requireAdultOnboarded`), protected-field modification defense (`403 FORBIDDEN_FIELD`), sanitized 2-layer DB error translation (`DomainError`), and SPA middleware/static serving on port 3000.
- **Firebase Authentication & Client State (`src/lib/firebase.ts`, `src/auth/AuthProvider.tsx`):** Integrated Google Sign-In (`signInWithPopup`), Email/Password registration & login, password recovery (`sendPasswordResetEmail`), logout, and memory-only ID token attachment (`Authorization: Bearer`).
- **Shared Validation & PII Redaction (`src/lib/validation.ts`):** Added authoritative UTC 18+ age evaluation, reserved-word & regex username validation, `https://`-only avatar URL check, booth modes & privacy patch validation, and strict public profile PII redaction.
- **Live Frontend Integration:** Wired Login (with Forgot Password modal), Register, 4-step persisted Onboarding wizard (18+ age gate, live `@username` check, 3–15 interests, privacy defaults), Profile & Interests editor, Settings (persisted capture defaults, Sign Out, confirmed `DELETE @username` deletion), Privacy Center (visibility/retention + blocked accounts), Home authenticated summary, `AppShell` user controls, and route/age/onboarding guards in `src/App.tsx`.
- **Automated Tests:** Added `src/lib/validation.test.ts` (7 pure unit tests) and `src/server/api.test.ts` (live HTTP integration suite against Cloud SQL PostgreSQL with automatic cleanup).

### Changed
- Updated `package.json` scripts to `"dev": "tsx server.ts"` and `"start": "node server.ts"`.
- Updated all 7 governance documents to reflect Phase 2 implementation and verification status.

---

## [0.2.0] — 2026-11-26 (Phase 1 — Foundation)

### Added
- **Design Token System (`src/index.css`, `index.html`):** Configured Tailwind CSS v4 `@custom-variant dark`, semantic Warm Studio Light (default) and Darkroom Capture Mode tokens, Google Fonts (`Outfit`, `Plus Jakarta Sans`, `JetBrains Mono`), zero-flash theme initialization script, and `prefers-reduced-motion` compliance.
- **Dual-Theme Architecture (`src/theme/*`):** Built `ThemeProvider`, `useTheme`, and pure theme state/storage utilities with `node:test` unit coverage (`src/theme/theme.test.ts`).
- **Routing & Navigation (`src/router/*`):** Built zero-dependency History API SPA router supporting all 16 approved screens, dynamic URL parameters (`/session/:id`, `/booth/live/:id`, `/studio/:photoSessionId`), 404 fallback, and the 7-item main navigation registry with `node:test` unit coverage (`src/router/routes.test.ts`).
- **Responsive Application Shells (`src/components/layout/*`):** Implemented `BrandWordmark`, strict 3-zone `LandingHeader`, desktop 240px rail + tablet/mobile drawer + compact bottom navigation `AppShell`, split-screen `AuthShell`, and `PageHeader` with flush sub-navigation tabs.
- **Reusable UI Component Kit (`src/components/ui/*`):** Implemented `Button`, `Surface`, `Input`, `Textarea`, `Select`, `Switch`, `Tabs`, `Modal`, `Toast` (`ToastProvider`), `Alert`, `Skeleton` (`PageLoadingFallback`), and `StudioImage`.
- **Error Handling & Loading States:** Implemented app-level and route-level React `ErrorBoundary` (`src/components/feedback/ErrorBoundary.tsx`) and lazy-loaded route code splitting with `Suspense` skeleton fallbacks (`src/App.tsx`).
- **Foundation Screens & Editorial Imagery:** Generated 3 bespoke studio photographs (`src/assets/images/*`) and built the editorial `LandingPage` plus truthful Phase 1 foundation shells for all 16 screens and `NotFoundPage` (zero fake backend or simulated cameras).

### Changed
- Updated `PRODUCT_SPECIFICATION.md`, `TECHNICAL_ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, and `SECURITY_AND_PRIVACY.md` to record all 5 approved Phase 0 decisions (18+ Only, Cloud SQL + Drizzle + Firebase Google & Email/Password Auth, Private Object Storage via `MediaStorageAdapter`, Server-vended TURN credentials, DuetBooth + Warm Studio Light / Darkroom themes).

---

## [0.1.0-spec] — 2026-11-26 (Phase 0 — Product Specification)

### Added
- Created `PRODUCT_SPECIFICATION.md`, `TECHNICAL_ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `SECURITY_AND_PRIVACY.md`, `DEVELOPMENT_PROGRESS.md`, `CHANGELOG.md`, and `TODO.md`.
- Configured `DuetBooth` identity in `metadata.json` and `index.html`.
