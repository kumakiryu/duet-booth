# DuetBooth — Security, Privacy & Safety Specification (Phase 0)

**Version:** 1.4.0 + v1.3.2 Cute Photo Frames (Licensed Sanrio Frames & Filter-First Photobooth Privacy Preserved & Verified)  
**Status:** Approved — Phases 0–14 + v1.3.1 + v1.3.2 Security, Privacy & Asset Compliance Controls Live & Verified: Default-Off Camera Privacy, 100% Client-Side Filter & Frame Processing, User-Supplied Licensed Sanrio Transparent PNG Assets (`public/assets/frames/licensed/*.png`, Zero Scraped/Imitated Characters), Server-Side `boothFrameId`/`boothFilterId` Allowlist Validation, Server-Side 18+ & Standing Enforcement on All REST/WS Endpoints, Explicit-Only Photobooth Publishing, Dual-Capture Co-Participant Consent, Live `/api/media/:assetId` Re-Authorization, and Bidirectional Block Enforcement (Phase 15+ NOT Started)

---

## 1. Core Safety & Privacy Tenets

Safety and privacy are foundational architectural constraints in DuetBooth — not UI disclaimers:

1. **Zero Anonymous Stranger Video:** Every session requires two authenticated accounts, valid age-cohort eligibility, explicit invitation acceptance, and explicit media consent.
2. **Zero Automatic Hardware Activation:** Cameras and microphones NEVER turn on automatically upon opening a screen, accepting an invite, or entering a lobby. Every `getUserMedia` call requires an explicit user gesture.
3. **Zero Silent Recording or Biometrics:** DuetBooth NEVER records live video/audio streams, NEVER transmits camera frames without explicit capture consent, and NEVER performs facial recognition, face-print hashing, or biometric matching.
4. **Private-by-Default Media & Explicit Publishing:** Every captured photo is private to its owner/consented participants by default. Captures are **never** auto-published to the Activity Feed, and no photo asset ever has an unauthenticated public URL — even explicitly published feed posts stream strictly through authenticated `/api/media/:assetId` authorization checks.
5. **Dual-Participant Consent Parity:** In a 2-person photobooth session, saving a dual composite requires explicit approval from **both** participants, and sharing that photo with a third connection requires explicit approval from **both** depicted participants.
6. **Instant Escape & Isolation:** Leaving a session or triggering Report & Block cuts local camera/mic tracks in `< 50ms`, severs WebRTC immediately, terminates the room server-side, and enforces mutual invisibility.

---

## 2. Threat Model & Concrete Mitigations

### 2.1 Trust Boundaries
- **Boundary 1 (Browser ↔ Express REST/WS Server):** All inputs untrusted. Enforced via Firebase ID token verification, strict Zod runtime schema validation, rate limiting, and parameterized Drizzle SQL queries.
- **Boundary 2 (Browser A ↔ Browser B via WebRTC):** Peer-to-peer DTLS-SRTP encrypted transport, initiated ONLY after server verifies both peers are authorized participants with `media_consent_granted = true` and zero active blocks between them.
- **Boundary 3 (Express Server ↔ Cloud SQL PostgreSQL):** Parameterized queries via Drizzle ORM over local Cloud SQL Auth Proxy (`SQL_HOST`), separate least-privilege runtime user (`SQL_USER`) vs admin migration user (`SQL_ADMIN_USER`), and sanitized error translation (zero raw DB/stack leaks to clients).

### 2.2 Threat Matrix
| Threat | Attack Vector | Architectural Defense |
| --- | --- | --- |
| **IDOR / Private Photo Scraping & Public Bucket Exposure** | Guessing UUIDs on `/api/media/:assetId` or `/api/photos/:id`, or misconfiguring storage bucket as public | Enforced live in Phase 7: mandatory `requireAuth` + `requireAdultOnboarded` + server-side owner / active-approved-share / zero-block verification before reading or minting short-lived signed URLs (`30–900s`, `Cache-Control: private, no-store`); non-sequential UUIDs and opaque server-generated storage keys; `SupabaseMediaStorageAdapter.verifyBucketPrivacy()` checks `bucket.public === false` and fails closed if `duet-booth` is missing or public. |
| **Adult–Minor Interaction** | Manipulating API query params or forging session invites across age tiers | Server-computed immutable `users.age_tier` verified inside every discovery query, connection request creation, and session invite handler. Cross-cohort requests always return `403 Forbidden`. |
| **Unauthorized WebRTC Signaling Injection & Spoofing** | Sending forged `offer`/`ice-candidate` packets, supplying spoofed `fromUserId`/`userId`, connecting from foreign origins, or bypassing media consent | Enforced live in Phase 4: HTTP upgrade `Origin` validation (`403`), 5-second first-frame Firebase ID token verification (never in URL query params), active 18+ onboarded verification, strict rejection of any client-supplied identity keys (`IDENTITY_SPOOF_REJECTED`), 64 KB payload limit, database-verified room membership and zero-block checks, and a strict mutual-consent gate (`MUTUAL_CONSENT_REQUIRED`) before any SDP/ICE relay is allowed. Server always attaches the authenticated `fromUserId`. |
| **Non-Consensual Photo Sharing & Upload Abuse** | Sharing photos without recipient/co-participant consent, or uploading spoofed/oversized/malicious files | Enforced live in Phase 7: shares require an active accepted mutual connection, zero blocks, explicit owner consent, explicit recipient approval (`pending_consent` → `active`), and explicit co-participant approval for dual photos before any media access is granted; uploads enforce bounded multipart streaming (`<= 10 MB`), magic-byte inspection (PNG/JPEG/WebP only), intrinsic dimension validation (`16–8192px`), SHA-256 checksums, and automatic object rollback on DB errors. |
| **XSS via Bio, Captions, or SVG Stickers** | Injecting `<script>` or malicious SVG event handlers in text overlays / profile bios | React safe text rendering (zero `dangerouslySetInnerHTML`); strict character limits; stickers come exclusively from a server-curated static catalog (no arbitrary user SVG uploads); uploaded images validated by magic bytes and re-encoded via Canvas. |
| **SQL Injection** | Malicious search/filter strings in Discovery or Gallery | 100% Drizzle ORM parameterized queries; zero string-concatenated SQL. |
| **Spam Invites / Harassment Flooding** | Automated scripts blasting connection requests or booth invites | Per-user sliding-window rate limits + automatic cooldowns + strict block checks before request creation. |
| **Session Hijacking / Token Theft** | Storing JWTs in `localStorage` vulnerable to extension/XSS exfiltration | Firebase ID tokens held strictly in JS memory and refreshed via SDK; sent via `Authorization: Bearer` header; zero wildcard CORS on authenticated endpoints. |
| **Secret Exposure** | Leaking DB credentials, TURN shared secrets, or `SUPABASE_SERVICE_ROLE_KEY` in client bundles, logs, or HTTP responses | Enforced live across Phases 2–11: all private secrets (`SUPABASE_SERVICE_ROLE_KEY`, `MEDIA_SIGNING_SECRET`, `TURN_SHARED_SECRET`, `TURN_CREDENTIAL`, database credentials) stay strictly on the server in `process.env`, are never prefixed with `VITE_`, are never logged (signed URLs are likewise never logged or persisted in PostgreSQL), and are never returned to clients. |
| **Messaging IDOR & Unauthorized Conversation Access** | Guessing `conversationId`, `messageId`, `requestId`, or attached `assetId` to read, send, edit, delete, react, or fetch media in another pair's chat | Enforced live in Phase 11: every `/api/messages/*` endpoint and `/ws` messaging handler requires verified Firebase Auth + active 18+ onboarded unrestricted standing (`requireAuth`, `requireAdultOnboarded`, `requireActiveUnrestricted`), verifies the caller is an authoritative participant of the target conversation (`403`/`404` otherwise), ignores any client-supplied sender/participant IDs (`IDENTITY_SPOOF_REJECTED` on WS), and enforces zero bidirectional blocks. |
| **Unsolicited Inbox Flooding & Request Privacy Leakage** | Non-connections messaging strangers directly, spamming requests, or probing whether a recipient read/declined a request | Enforced live in Phase 11: non-connected users cannot open a direct conversation without an accepted `message_requests` record; respects recipient's `allow_message_requests` (`connections_only` | `eligible_users` | `nobody`); declining never exposes inbox contents or recipient activity; deduplicates pending requests via partial unique index and rate-limits request/message sends. |
| **Unauthorized Private Photo Attachment Access or Dual-Photo Leakage** | Attaching another user's photo, sharing a dual-capture photo in chat without co-participant consent, or viewing an attachment after deletion/block | Enforced live in Phase 11: `sendMessage` verifies sender owns the `photoId`, enforces `DUAL_CONSENT_REQUIRED` if a dual-capture photo depicts a third party, authorizes `GET /api/media/:assetId` strictly for active non-blocked participants on active non-deleted `message_attachments` (never raw `source_asset_ids`), and immediately revokes attachment access upon photo deletion, message delete-for-everyone, user block, or account deletion. |
| **Messaging XSS & Oversized Payloads** | Injecting HTML/script tags into message text, replies, request notes, or reactions | Enforced live in Phase 11: React renders all message text, previews, and notes strictly as escaped plain text (zero `dangerouslySetInnerHTML`), enforces `<= 2000`-char messages and `<= 500`-char request notes, restricts reactions to 7 curated emojis, and enforces the `64 KB` WebSocket frame ceiling. |
| **Unauthorized Feed Publishing, Media Leakage & Hidden-Profile Exposure** | Publishing another user's photo, publishing a dual-capture photo without co-participant consent, publishing `'everyone'` posts from a hidden profile, or fetching feed media after post/photo deletion or block | Enforced live in Phase 14: `createFeedPost` verifies explicit photo ownership, active non-deleted/non-restricted photo standing, dual-capture co-participant consent (`DUAL_CONSENT_REQUIRED`), and rejects `'everyone'` posts from hidden profiles (`HIDDEN_PROFILE_PUBLIC_POST_DISALLOWED`). `authorizeAssetAccess` re-evaluates live `feed_posts` audience, moderation status, photo standing, and bidirectional blocks on every `/api/media/:assetId` read; never exposes raw `source_asset_ids` or storage object keys. |
| **Feed Caption/Comment XSS, Like Manipulation & Notification Spam** | Injecting HTML/script markup into post captions or comments, forging duplicate likes, or flooding notifications across blocked/self accounts | Enforced live in Phase 14: server validators strictly reject HTML/script tags and enforce `<= 500` chars on captions and comments; `post_reactions` enforces `UNIQUE (post_id, user_id)` with transactional counts; `feed_notifications` enforces `UNIQUE (dedup_key)` and `CHECK (recipient_user_id <> actor_user_id)`, respects `activity_notifications_enabled`, skips blocked pairs, and enforces dedicated post/comment/reaction sliding-window rate limiters. |

---

## 3. Age Assurance & 18+ Access Enforcement (Approved)

1. **Mandatory 18+ Onboarding Gate:** Every newly authenticated user must provide their Date of Birth before accessing Discover, Connections, or Photobooth.
2. **Under-18 Hard Block:** If server-computed age `< 18`, onboarding is refused, `users.age_verification_status` is set to `'underage_blocked'`, no social profile is activated, and every discovery, connection, invitation, and session API returns `403 Forbidden`.
3. **Immutability:** Once verified, `date_of_birth` cannot be edited via self-service profile endpoints, preventing circumvention of age assurance checks.
4. **Underage Safety Reporting:** Any user suspected of being underage can be reported via the `underage_concern` category, triggering immediate session restriction pending moderation review.

---

## 4. Explicit Consent & Media Permission Protocol

### 4.1 Hardware Permissions & Capture Isolation (Enforced Live in Phases 4–5)
- Camera (`video`) and microphone (`audio`) permissions are requested **separately** and **only** after the user clicks an explicit enable action inside `/booth/setup`, `/booth/live`, or an active, mutually consented session (`/session/:id`).
- Both camera and microphone default to **OFF** on every screen and session entry; selecting a camera device while the camera is OFF never activates hardware. PostgreSQL also enforces a database-level check preventing `camera_enabled` or `mic_enabled` from being enabled in sessions unless `media_consent_granted = true`.
- Seven distinct live status dimensions prevent consent or state conflation: **Session Connection**, **Camera Permission**, **Microphone Permission**, **Media Transport**, **Capture Coordination**, **Local Capture State**, and **Remote Readiness**.
- All Phase 5 capture coordination payloads travel over the authenticated, mutually consented `duetbooth-control` `RTCDataChannel` with strict JSON schema validation (`MAX_CAPTURE_DC_BYTES = 16 KB`, `sessionId` scoping, duplicate `msgId` rejection, stale `sequenceId` rejection). Zero raw image bytes are transmitted over WebSocket or DataChannel, and zero silent uploads occur.
- Captured frames and composed layout previews remain strictly temporary in browser memory (`PhotoResourceRegistry`) and are immediately revoked (`URL.revokeObjectURL`) alongside synchronous `track.stop()` and timer cancellation when leaving a session, blocking a peer, or terminating the session.

### 4.2 Five-Stage Mutual Consent Checkpoints
1. **Connection Consent (Live — Phase 3):** Both users explicitly accept a mutual connection before session invitations are permitted.
2. **Session Invitation Consent (Live — Phase 4):** Invitee sees who is inviting, optional note, and a 60-second expiration timer with a clear notice that camera/mic remain OFF, and explicitly clicks **Accept & Prepare**.
3. **Live Media Consent (Live — Phase 4):** Both users explicitly grant media session consent (`session_participants.media_consent_granted = true`) before WebRTC SDP/ICE relay or camera/mic toggles become active.
4. **Synchronized Capture Readiness Consent (Live — Phase 5):** Strictly separate from session/camera consent. One participant proposes a sequence (`Prepare`), the peer explicitly clicks **Accept & Prepare** (or **Decline**), and both participants explicitly confirm **I'm Ready to Capture** before any countdown or frame capture starts. Synchronized individual retakes likewise require explicit peer acceptance.
5. **Persistent Save & Share Consent (Live — Phase 7):**
   - Saving compositions from Dual Photobooth, Solo Photobooth, or Creative Studio requires explicit save consent (`consentToSave: true`), recorded in `photo_consents`.
   - Sharing any saved photo with an accepted connection requires explicit owner consent + explicit recipient approval (`photo_shares.status = 'active'`) before the recipient can access the media; dual-participant photos additionally require explicit co-participant approval before third-party sharing activates.
   - Instant revocation by owner or co-participant immediately blocks further in-app access and new signed URLs; UI honestly informs users that revocation cannot delete files previously saved locally on another person's device.

---

## 5. Abuse Prevention, Rate Limiting & Moderation Workflows

### 5.1 Rate Limits (Server-Enforced)
| Action | Limit | Window | On Exceed |
| --- | --- | --- | --- |
| Connection Requests Sent | 15 requests | 1 hour | `429` + friendly cooldown timer |
| Session Invitations Sent | 10 invites (max 1 active pending at a time) | 15 minutes | `429` + cooldown |
| Auth / Profile Updates | 30 mutations | 15 minutes | `429` |
| Photo Uploads / Exports | 30 uploads | 15 minutes | `429` |
| WebSocket Signaling Messages | 60 messages / sec burst, 20/sec sustained | 1 minute | Throttle / disconnect abusive socket |
| Direct Messages Sent (HTTP & WS) | 40 messages (HTTP) / 30 messages (WS) | 1 minute | `429` / `WS_RATE_LIMITED` |
| Message Requests Sent | 10 requests | 1 hour | `429` + cooldown |
| Message Reactions & Edits | 60 reactions / 30 edits | 1 minute / 5 minutes | `429` |
| Typing Indicators (WS) | 30 events | 1 minute | Silently throttled (`WS_RATE_LIMITED`) |
| Studio Preset Mutations (HTTP) | 30 requests | 1 minute | `429` (`RATE_LIMITED`) |
| Shared Virtual Studio Sync (HTTP/WS) | 60 updates | 1 minute | `429` / `WS_RATE_LIMITED` |
| Feed Posts Published (`feedPostRateLimiter`) | 20 posts | 15 minutes | `429` (`FEED_POST_RATE_LIMITED`) |
| Feed Comments Created (`feedCommentRateLimiter`) | 60 comments | 15 minutes | `429` (`FEED_COMMENT_RATE_LIMITED`) |
| Feed Post Likes/Unlikes (`feedReactionRateLimiter`) | 120 actions | 15 minutes | `429` (`FEED_REACTION_RATE_LIMITED`) |
| Admin Dashboard Reads (`adminReadRateLimiter`) | 120 requests | 1 minute | `429` (`ADMIN_RATE_LIMITED`) |
| Admin Dashboard Mutations (`adminMutationRateLimiter`) | 30 mutations | 5 minutes | `429` (`ADMIN_RATE_LIMITED`) |
| Reports Submitted | 10 reports | 24 hours | `429` (prevents false-report flooding) |

### 5.2 Blocking Semantics (Immediate & Bidirectional — Live in Phases 3–15)
When User A blocks User B (or submits a Report with block enabled, or deletes their account):
- Any active `sessions` shared by A and B are immediately transitioned to `ended` (`end_reason = 'blocked'` or `'account_deleted'`), WebSocket `session:terminated` is pushed immediately to both clients, and both browsers close their `RTCPeerConnection` and stop all local camera/mic tracks.
- Any `connections` or pending `connection_requests` between A and B are removed/declined.
- Any `photo_shares` (active or pending) between A and B are immediately revoked in Cloud SQL (`status = 'revoked'`), immediately cutting off further media reads and signed-URL issuance.
- Any pending `message_requests` between A and B are immediately canceled, active `message_attachments` in their conversation are revoked (`status = 'revoked'`), and all subsequent messaging endpoints and `/ws` messaging events between A and B are blocked (`403 USER_BLOCKED`).
- All cross-user `feed_posts`, `post_comments`, `feed_activity_events`, and feed `/api/media/:assetId` reads become immediately inaccessible in both directions, and any cross-user `feed_notifications` between A and B are immediately purged (`purgeFeedNotificationsBetweenUsers`).
- Neither A nor B appears in the other's Discover feed, Activity Feed, search results, invitation eligibility, or messaging initiation flows.

### 5.3 Reporting & Moderation Pipeline
- Structured report categories: `harassment`, `inappropriate_content`, `underage_concern`, `impersonation`, `spam`, `non_consensual_sharing`, `other`.
- Users can submit reports from any Profile, Connection Request, Gallery Shared Item, Live Session (triggering immediate kill-switch), or the Report & Safety Center.
- Automated protective thresholds: Multiple unique-reporter safety flags within a rolling window automatically restrict discovery/invite privileges (`account_status = 'restricted'`) pending moderator review.
- Account restrictions (`warning`, `cooldown_24h`, `discovery_restrict`, `session_restrict`, `suspend`) are logged in `moderation_actions` and enforced by backend middleware.

---

## 6. Privacy Controls & Data Rights

- **Granular Privacy Center (`/settings/privacy`):**
  - Profile Discoverability (`Eligible Discovery`, `Connections Only`, `Hidden`).
  - Online Status (`Everyone Eligible`, `Connections Only`, `Nobody`).
  - Session Invite Gate (`Connections Only` default vs `Compatible Matches`).
  - Default Mic State (`Muted` default).
  - Automatic Photo Retention (`Keep Forever`, `30 Days`, `90 Days`, `365 Days`).
  - **Messaging Privacy (Phase 11):** Allow Message Requests (`Connections Only`, `Eligible Users`, `Nobody`), Show Read Receipts (strictly reciprocal — disabling hides yours and prevents seeing others'), Show Typing Indicators, Message Notifications, and Hide Message Previews.
  - **Profile Customization & Unified Profile Privacy (Phase 12 & Refinement):**
    - Both the live Instagram-style profile (`UnifiedProfileView`) and the Profile Customization Studio preview render media strictly through private authenticated endpoints (`/api/media/:assetId`); zero public storage URLs are ever exposed.
    - All 8 themes, 5 layout templates, 8 preset banners, 8 widget types, and 12 inline SVG stickers come strictly from server-validated curated registries — arbitrary CSS, HTML, JavaScript, external image URLs, and raw markup in custom notes are rejected server-side (`400`).
    - Achievement badges are computed strictly server-side from verified Cloud SQL activity facts and cannot be forged by client payloads.
    - Featured photobooth strips, featured albums, and About-tab widgets enforce live server-side audience visibility (`everyone` / `connections_only` / `only_me`), dual-capture co-participant consent, bidirectional blocks, and immediate revocation upon photo deletion.
  - **Virtual Photo Studio Privacy & Security (Phase 13):**
    - Camera remains strictly **OFF by default** in `/booth/virtual` and shared dual rooms; selecting virtual environments, lighting sliders, props, or presets never activates a webcam or microphone without explicit user opt-in, and syncing studio state in a dual session never overrides either participant's independent camera/mic consent.
    - All 8 environments, 4 seasonal palettes, 7 bounded lighting controls, 12 curated vector props, and optional decorative captions are validated server-side against strict allowlists (`validateVirtualStudioConfig`, `validateStudioPresetInput`) — arbitrary HTML/script markup, external prop URLs, unknown environment/prop IDs, and out-of-range coordinates are rejected (`400`).
    - Private studio presets (`studio_presets`) are strictly owner-scoped (`WHERE id = $1 AND user_id = $2`, capped at 24 per user); cross-user read/edit/delete attempts fail closed (`404`).
    - Shared dual-session Virtual Studio state (`GET/PUT /api/sessions/:sessionId/virtual-studio` and `/ws` `session:studio_update`) enforces active session participation, 18+ onboarded unrestricted standing, bidirectional block checks, rate limiting, and `FOR UPDATE` monotonic revision locking (`409 STUDIO_REVISION_CONFLICT` with authoritative resync).
  - **Filter-First Photobooth & Cute Photo Frames Privacy, Security & IP Compliance (v1.3.1–v1.3.2):**
    - Camera and microphone remain strictly **OFF by default** in `/booth/live`, `/booth/virtual`, `/booth/setup`, and `/session/:id`; switching filters, adjusting filter intensity, picking layouts, or selecting photo frames never activates camera or microphone hardware without an explicit user gesture.
    - All 8 live booth filters (`Original`, `Natural`, `Warm`, `Vintage`, `Soft`, `Vivid`, `Black & White`, `Dreamy`) and all 7 optional photo frame entries (`Original / No Frame` + 6 licensed Sanrio transparent-center PNG frames) execute 100% locally in the browser; raw camera frames are never streamed or uploaded to the server, `FrameAssetCache.dispose()` releases cached image references on unmount, and all tracks and temporary Object URLs (`blob:` including temporary `unframedBlob` handles) are cleanly revoked on leave, unmount, or block/termination.
    - Server-side `validateEditRecipePayload` strictly allowlists `boothFrameId` and `boothFilterId` values inside `photos.edit_recipe`, and all final saved binaries continue to live exclusively in private Supabase Storage (`duet-booth`) behind authenticated `/api/media/:assetId` delivery.
    - All existing legal, age-assurance, consent, blocking, reporting, and private-gallery controls remain completely intact.
  - **Activity & Social Feed Privacy & Moderation (Phase 14):**
    - Granular Privacy Center toggles under **Activity & Feed Privacy**: `showActivityInFeed` (controls whether lightweight connection activity events appear in connections' feeds) and `activityNotificationsEnabled` (controls whether feed likes, comments, replies, and connection activity create persisted or live `/ws` notifications).
    - Every post defaults to `connections_only`, requires explicit user action to publish from owned private gallery strips, enforces dual-capture co-participant consent, prevents hidden profiles from publishing `'everyone'` posts, and re-authorizes every `/api/media/:assetId` feed image request live on the server.
    - Contextual post and comment reporting (`targetType: 'feed_post' | 'post_comment'`) routes into the staff-only Moderation Console (`/moderation`) with evidence inspection and audited `restrict_post`, `restore_post`, `restrict_comment`, and `restore_comment` enforcement.
  - **Admin Dashboard & Platform Governance Security (Phase 15 — `v1.5.0`):**
    - **Strict Server-Side Admin RBAC (`requireAdmin`):** Every `/api/admin/*` endpoint verifies Firebase ID tokens server-side and enforces `role === 'admin'`, `accountStatus === 'active'`, `ageVerified18Plus === true`, `onboardingCompleted === true`, and `ageVerificationStatus !== 'underage_blocked'`. Unauthenticated users (`401`), ordinary members (`403`), moderators (`403`), and restricted/disabled accounts are rejected server-side and logged as `'admin_access_denied'` in `safety_audit_events`.
    - **No Public Admin Registration, Self-Promotion, or Last-Admin Lockout:** Verified-email `ADMIN_BOOTSTRAP_EMAILS` requires `emailVerified === true` and `accountStatus === 'active'`. Role mutations and disable/restore actions serialize under PostgreSQL advisory lock `pg_advisory_xact_lock(hashtext('duetbooth:admin:role_and_status'))`, blocking self-demotion, self-disable, removal/disabling of the last active administrator, and restoration of underage-blocked accounts.
    - **Immediate Enforcement on Account Disable:** Disabling an account inside `/admin/users` requires confirmation + an administrative reason (`10–500` chars), records `moderation_actions` & `safety_audit_events`, immediately terminates active sessions in Cloud SQL, closes active `/ws` sockets (`4003`), and evicts cached server auth tokens (`invalidateUserTokenCache`).
    - **Strict Data Minimization & No Impersonation:** Admin APIs never expose passwords, auth tokens, storage object keys, private gallery browsing, or private message contents (analytics report aggregate non-deleted message row counts only); emails in admin listings are masked (`maskEmailForAdminDisplay`); administrator impersonation is intentionally unimplemented; private media inspection remains strictly scoped to reports inside `/moderation`; `/api/admin/health` returns secret-free status indicators only; all `/api/admin/*` responses send `Cache-Control: private, no-store`; audit logs are strictly read-only; and switching accounts immediately resets client-side admin UI state via keyed mounting.
  - Blocked Users management.
  - Personal Data Summary & Export (JSON metadata export of user's own profile, connections, and gallery index).
- **Secure Account Deletion (`DELETE /api/me` — Live Across Phases 2–15):**
  - Requires explicit typed confirmation (`DELETE @username`).
  - Immediately closes active WebSocket/booth sessions.
  - Purges owned private media objects (including custom profile banners) from configured private object storage (`MediaStorageAdapter`, queueing durable `photo_cleanup_jobs` if any remote delete fails transiently).
  - Revokes all `photo_shares` and `message_attachments` granted to/from the user and cascades deletion across `users`, `profiles`, `privacy_preferences`, `user_interests`, `connections`, `blocks`, `conversations`, `conversation_participants`, `message_requests`, `messages`, `message_reactions`, `message_attachments`, `profile_customizations`, `profile_widgets`, `profile_featured_items`, `profile_decorations`, `studio_presets`, `feed_posts`, `post_reactions`, `post_comments`, `feed_activity_events`, `feed_notifications`, `photos`, `photo_assets`, `photo_shares`, and `photo_consents`.
  - Clears local client memory state and signs out auth session.
