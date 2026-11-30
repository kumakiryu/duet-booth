# DuetBooth — Security, Privacy & Safety Specification (Phase 0)

**Version:** 1.1.0 (Phase 11 Social Messaging Security & Privacy Enforced & Verified)  
**Status:** Approved — Phases 0–11 Security & Privacy Controls Live & Verified: Server-Side 18+ & Standing Enforcement on All Messaging REST/WS Endpoints, Strict Participant IDOR Isolation, WS Identity-Spoof Rejection, Message Request Inbox Protection, Reciprocal Read-Receipt & Typing Privacy, Private Photo Attachment Consent & Instant Revocation, Plain-Text XSS Prevention, and Dedicated Messaging Rate Limits (Phases 12–14 NOT Started)

---

## 1. Core Safety & Privacy Tenets

Safety and privacy are foundational architectural constraints in DuetBooth — not UI disclaimers:

1. **Zero Anonymous Stranger Video:** Every session requires two authenticated accounts, valid age-cohort eligibility, explicit invitation acceptance, and explicit media consent.
2. **Zero Automatic Hardware Activation:** Cameras and microphones NEVER turn on automatically upon opening a screen, accepting an invite, or entering a lobby. Every `getUserMedia` call requires an explicit user gesture.
3. **Zero Silent Recording or Biometrics:** DuetBooth NEVER records live video/audio streams, NEVER transmits camera frames without explicit capture consent, and NEVER performs facial recognition, face-print hashing, or biometric matching.
4. **Private-by-Default Media:** Every captured photo is private to its owner/consented participants. No public photo feed exists, and no photo asset has an unauthenticated public URL.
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
| Reports Submitted | 10 reports | 24 hours | `429` (prevents false-report flooding) |

### 5.2 Blocking Semantics (Immediate & Bidirectional — Live in Phases 3–11)
When User A blocks User B (or submits a Report with block enabled, or deletes their account):
- Any active `sessions` shared by A and B are immediately transitioned to `ended` (`end_reason = 'blocked'` or `'account_deleted'`), WebSocket `session:terminated` is pushed immediately to both clients, and both browsers close their `RTCPeerConnection` and stop all local camera/mic tracks.
- Any `connections` or pending `connection_requests` between A and B are removed/declined.
- Any `photo_shares` (active or pending) between A and B are immediately revoked in Cloud SQL (`status = 'revoked'`), immediately cutting off further media reads and signed-URL issuance.
- Any pending `message_requests` between A and B are immediately canceled, active `message_attachments` in their conversation are revoked (`status = 'revoked'`), and all subsequent messaging endpoints and `/ws` messaging events between A and B are blocked (`403 USER_BLOCKED`).
- Neither A nor B appears in the other's Discover feed, search results, invitation eligibility, or messaging initiation flows.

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
  - Blocked Users management.
  - Personal Data Summary & Export (JSON metadata export of user's own profile, connections, and gallery index).
- **Secure Account Deletion (`DELETE /api/me` — Live Across Phases 2–11):**
  - Requires explicit typed confirmation (`DELETE @username`).
  - Immediately closes active WebSocket/booth sessions.
  - Purges owned private media objects from configured private object storage (`MediaStorageAdapter`, queueing durable `photo_cleanup_jobs` if any remote delete fails transiently).
  - Revokes all `photo_shares` and `message_attachments` granted to/from the user and cascades deletion across `users`, `profiles`, `privacy_preferences`, `user_interests`, `connections`, `blocks`, `conversations`, `conversation_participants`, `message_requests`, `messages`, `message_reactions`, `message_attachments`, `photos`, `photo_assets`, `photo_shares`, and `photo_consents`.
  - Clears local client memory state and signs out auth session.
