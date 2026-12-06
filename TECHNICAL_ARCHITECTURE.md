# DuetBooth — Technical Architecture (Phase 0)

**Version:** 1.4.0 + v1.3.2 Cute Photo Frames (Filter-First Photobooth & Optional Photo Frames)  
**Status:** Approved — Phases 0–14 + v1.3.1 Filter-First Photobooth + v1.3.2 Cute Photo Frames Complete & Verified (Cloud SQL PostgreSQL 36 Live Tables, Single Authenticated `/ws` Gateway, Private Object Storage via `MediaStorageAdapter`; Phase 15+ NOT Started)

---

## 1. Stack Evaluation & Architecture Decision Records (ADRs)

### ADR-001: Full-Stack Runtime & Hosting Model
- **Decision:** Single unified Node.js + TypeScript full-stack server (`server.ts` using Express) serving:
  - REST API routes under `/api/*`
  - WebSocket real-time signaling & session gateway on `/ws` (same port `3000`, HTTP Upgrade)
  - Vite dev middleware in development / pre-built static React SPA (`dist/`) in production
- **Why:** Eliminates cross-origin cookie/CORS complexity, runs natively on port 3000 in this environment and on Cloud Run / Node hosts, and enables low-latency in-process coordination between HTTP API mutations and WebSocket room broadcasts.
- **Alternatives Considered:** Separate Vercel frontend + standalone signaling microservice (adds deployment split, CORS complexity, and cold-start WebSocket drops).

### ADR-002: Relational Database & ORM
- **Decision:** **PostgreSQL via Google Cloud SQL** + **Drizzle ORM** (`drizzle-orm/node-postgres` + `pg` connection pool via `SQL_HOST` Unix socket) + `drizzle-kit` migrations.
- **Why:** The domain is fundamentally relational (normalized entities with strict foreign keys, composite unique constraints for mutual connections/blocks, transactional consent records, and indexed compatibility queries). Cloud SQL PostgreSQL provisions natively in this environment with full ACID transactions and scale-to-zero operational efficiency.
- **Alternatives Considered:**
  - *External Supabase:* Requires manual external project provisioning outside this environment; our Drizzle PostgreSQL schema remains standard PostgreSQL and portable if ever migrated.
  - *Firestore (NoSQL):* Poor fit for multi-way relational joins (interests overlap + mutual exclusion of blocks + age-gate filtering + relational consent records).

### ADR-003: Authentication & Session Security (Approved)
- **Decision:** **Firebase Authentication** supporting both **Google Sign-In (`signInWithPopup`)** and **Email/Password Authentication**, verified server-side on every HTTP request and WebSocket handshake via `firebase-admin` (`verifyIdToken`), paired with PostgreSQL `users` upsert (`onConflictDoUpdate` on `auth_uid`).
- **Why:** Native pairing with Cloud SQL in this runtime, resilient inside iframe preview contexts (`signInWithPopup`), flexible sign-in options for users without Google accounts, and short-lived cryptographically signed JWTs held strictly in client memory (never `localStorage`).

### ADR-004: Real-Time Communication Architecture & TURN Relay (Approved & Live in Phase 4)
- **Decision:** Strictly separate **three** independent layers:
  1. **Signaling Transport (`src/server/ws-signaling.ts` on `/ws`):** Authenticated JSON envelope transport (`noServer: true`, `maxPayload: 64 KB`) validating HTTP upgrade `Origin`, authenticating via 5-second first-frame `{ type: 'auth', token }` Firebase ID token verification (never in query strings), enforcing duplicate-socket supersede (`4009`), heartbeat RTT, 15s reconnect grace, and room-scoped event routing.
  2. **Session Management Service (`src/lib/session.ts` + `src/db/session-repository.ts`):** Server-authoritative 9-state machine (`invitation_pending → invitation_accepted → ready → connecting → connected ↔ reconnecting → ended | failed | expired`), enforcing mutual connections, 18+ eligibility, blocks, pair advisory locks, TTL expiration sweeps, and PostgreSQL persistence.
  3. **Media Transport (`src/lib/webrtc-manager.ts` + `src/lib/media-permissions.ts`):** Browser WebRTC `RTCPeerConnection` using glare-free Perfect Negotiation (`polite = localUserId < remoteUserId`), a `duetbooth-control` DataChannel so ICE+DTLS+SCTP establishes even with camera/mic OFF by default, dynamic `setVideoTrack`/`setAudioTrack` renegotiation, automatic ICE restart, live 2-second `pc.getStats()` diagnostics, STUN, and server-side RFC 8489 HMAC-SHA1 ephemeral or static TURN credentials served strictly via authenticated `GET /api/sessions/:sessionId/ice-config` (`Cache-Control: private, no-store`). **Video frames are NEVER streamed over WebSockets and TURN secrets are NEVER embedded in frontend bundles.**
- **Why:** WebSockets are TCP-based and unsuitable for real-time video. WebRTC delivers sub-150ms UDP media directly peer-to-peer while keeping TURN secrets protected on the server.

### ADR-005: Media Processing, Filters & Photo Studio Canvas
- **Decision:**
  - **Camera Access:** Native `navigator.mediaDevices.getUserMedia` + `enumerateDevices` + `devicechange` listener.
  - **Live Camera Preview Filters:** GPU-accelerated CSS `filter` pipeline + lightweight SVG/Canvas decorative overlays (guarantees 30–60fps on consumer laptops and mobile phones).
  - **Capture & Studio Composition Engine:** Deterministic **HTML5 Canvas 2D** offscreen compositor for multi-shot layouts, pixel-level color adjustments (temperature, exposure, grain, vignette, cartoon posterization), and lossless PNG/JPEG/WebP export.
  - **Interactive Decorations Layer (Phase 6):** Lightweight vector/DOM-synced Canvas transform controller supporting drag, resize, rotate, z-order, and JSON recipe serialization.
- **Why:** Native Canvas 2D works universally across Chromium, Safari, and Firefox without WebGL context-loss bugs or heavy bundle bloat, and produces pixel-identical exports across devices.

### ADR-006: Private Object Media Storage Strategy (Live in Phase 7, v0.8.0)
- **Decision:** Store **all metadata, ownership, sharing permissions, consent records, cleanup jobs, and non-destructive edit recipes in Cloud SQL PostgreSQL** (`photo_assets`, `photos`, `photo_shares`, `photo_consents`, `photo_cleanup_jobs`), and store **actual image binaries exclusively in private object storage** behind the swappable `MediaStorageAdapter` interface (`src/server/storage/*`):
  - **Primary Production Provider (`MEDIA_STORAGE_PROVIDER=supabase`):** `SupabaseMediaStorageAdapter` (`src/server/storage/supabase-adapter.ts`) using `@supabase/supabase-js` strictly server-side with `SUPABASE_URL=https://hxfccpadsbunynignbwn.supabase.co`, `SUPABASE_STORAGE_BUCKET=duet-booth`, and server-only `SUPABASE_SERVICE_ROLE_KEY`. Verifies bucket existence and private posture (`public === false`) and fails closed if the bucket is missing or accidentally public; retries transient `408`/`429`/`5xx` storage errors without retrying `4xx` validation/auth failures; verifies post-upload object size with automatic rollback on mismatch.
  - **Alternate Cloud Provider (`MEDIA_STORAGE_PROVIDER=gcs`):** `GcsMediaStorageAdapter` (`src/server/storage/gcs-adapter.ts`).
  - **Development-Only Local Adapter (`MEDIA_STORAGE_PROVIDER=local_private`):** `LocalPrivateDiskStorageAdapter` (`src/server/storage/local-private-adapter.ts`) with strict `path.resolve` + `path.sep` confinement (refused in production unless explicitly overridden).
  - **Fail-Closed Startup Validation:** `validateStorageStartupConfig` refuses silent fallback to unconfigured/local storage in production and exposes honest non-secret status via `GET /api/gallery/storage-status`.
- **Database Boundary:** Cloud SQL PostgreSQL remains the sole relational database (no migration to Supabase Postgres or Supabase Auth). Neither raw image binaries (`BYTEA`) nor signed URLs are stored in PostgreSQL.
- **Access Enforcement:** Every upload validates magic bytes (`PNG`, `JPEG`, `WebP`), intrinsic dimensions (`16–8192px`), and `<= 10 MB` size limits (`MEDIA_MAX_UPLOAD_BYTES`) before writing to unpredictable server-generated storage keys (`private/v1/<ownerHash16>/<yyyy>/<mm>/<category>_<rand32>.<ext>`). Every media read routes through authenticated, ownership/approved-share-verified `/api/media/:assetId` or short-lived signed URLs (`POST /api/media/:assetId/signed-url`, `30–900s` TTL via `MEDIA_SIGNED_URL_TTL_SEC`, `Cache-Control: private, no-store`).
- **Why:** Keeps Cloud SQL PostgreSQL lean and fast for relational queries while providing private cloud object storage with zero public photo URLs, strict server-side secret isolation, and durable deletion rollback/cleanup.

---

## 2. High-Level System Topology

```
┌────────────────────────────────────────────────────────────────────────────┐
│                         BROWSER CLIENT (React 19 SPA)                      │
│                                                                            │
│  ┌──────────────┐  ┌──────────────────┐  ┌─────────────────────────────┐   │
│  │ UI Views &   │  │ Photobooth &     │  │ Real-Time Client Modules    │   │
│  │ Router (16)  │  │ Studio Engine    │  │ • SignalingClient (WS)      │   │
│  │ • Tailwind4  │  │ • MediaDevices   │  │ • ClockSync (RTT offset)    │   │
│  │ • Motion     │  │ • Canvas 2D Comp │  │ • WebRTCPeerManager (P2P)   │   │
│  │ • Undo Stack │  │ • Filter Engine  │  │ • Heartbeat & Reconnect     │   │
│  └──────┬───────┘  └────────┬─────────┘  └──────────┬──────────┬───────┘   │
└─────────┼───────────────────┼───────────────────────┼──────────┼───────────┘
          │ HTTPS REST        │ Local Camera/Mic      │ WSS /ws  │ DTLS-SRTP
          │ (Bearer ID Token) │ (Explicit Consent)    │ (Auth)   │ (P2P Media)
          ▼                   ▼                       ▼          ▼
┌──────────────────────────────────────────────────────────┐  ┌──────────────┐
│           EXPRESS + WS BACKEND (server.ts :3000)         │  │ STUN / TURN  │
│                                                          │  │ (ICE Relay)  │
│  ┌────────────────────┐  ┌────────────────────────────┐  │  └──────────────┘
│  │ Security Middleware│  │ Real-Time Core             │  │
│  │ • Firebase Verify  │  │ • RoomRegistry (in-memory) │  │
│  │ • Age Cohort Guard │  │ • SessionStateMachine      │  │
│  │ • Rate Limiter     │  │ • SyncCountdownCoordinator │  │
│  │ • Block Enforcement│  │ • SignalingRelay (SDP/ICE) │  │
│  └─────────┬──────────┘  └─────────────┬──────────────┘  │
│            │                           │                 │
│  ┌─────────▼───────────────────────────▼──────────────┐  │
│  │ Domain Services (Auth, Discovery, Sessions,        │  │
│  │ Photobooth, Gallery, Consent, Safety/Moderation)   │  │
│  └─────────────────────────┬──────────────────────────┘  │
└────────────────────────────┼─────────────────────────────┘
                             │ Drizzle ORM (pg.Pool via SQL_HOST)
                             ▼
┌──────────────────────────────────────────────────────────┐  ┌─────────────────────────────┐
│            CLOUD SQL FOR POSTGRESQL (Normalized)         │  │  PRIVATE OBJECT STORAGE     │
│  • Identity, Profiles, Interests, Privacy                │  │  (MediaStorageAdapter)      │
│  • Connections, Requests, Blocks, Reports, Moderation    │  │  • Supabase Storage         │
│  • Sessions, Participants, Events, Consents              │  │    Bucket: duet-booth       │
│  • photo_assets (keys/hashes only), photos, photo_shares,│  │    (Private, Server-Only)   │
│    photo_consents, photo_cleanup_jobs (zero binaries)    │  │  • Swappable: GCS / Local   │
└──────────────────────────────────────────────────────────┘  └─────────────────────────────┘
```

---

## 3. Modular Backend & Real-Time Architecture

### 3.1 Real-Time Layer Separation
| Module | Responsibility | Does NOT Do |
| --- | --- | --- |
| `SignalingGateway` (`src/server/ws-signaling.ts`) | Validates HTTP upgrade `Origin`, authenticates via first-frame Firebase ID token, rejects identity-spoofing fields, enforces mutual-consent gate on SDP/ICE relay, attaches server-verified `fromUserId`, runs ping/pong heartbeats, 15s reconnect grace timers, graceful shutdown, and (Phase 11) handles real-time 1:1 messaging events (`message:send`, `message:read`, `message:typing`, `message:typing_stopped`), server-pushed `message:*` / `conversation:*` / `message_request:*` envelopes, and dedicated chat/typing WS rate limiters. | Does not stream media frames, accept client-asserted user IDs, or persist ephemeral typing indicators. |
| `SessionRepository` & `src/lib/session.ts` | Authoritative 9-state transition evaluator, transactional PostgreSQL persistence with canonical pair advisory locking, 60s invite TTL & 60m session TTL sweeps, invitation sliding-window rate limiting, and instant block/account-deletion kill-switch. | Does not inspect SDP internals or touch browser camera streams. |
| `MessagingRepository` & `src/lib/messaging.ts` (Live in Phase 11) | Pure messaging domain validation (`2000`-char messages, `500`-char request notes, 7 reaction emojis, 6 accessible themes, 15m edit window, keyset cursors, reciprocal read-receipt & typing privacy helpers) and transactional Cloud SQL persistence for `conversations`, `conversation_participants`, `message_requests`, `messages`, `message_reactions`, and `message_attachments`. | Does not bypass block/standing/18+ checks, leak raw storage keys, or allow unconsented dual-capture photo sharing. |
| `SignalingProvider` & `SignalingClient` (`src/components/session/SignalingProvider.tsx`, `src/lib/signaling-client.ts`) | Maintains a single authenticated WebSocket connection per browser tab (preventing `4009` self-supersede between global invite banners, unread message badges, active chats, and active booth rooms), exponential backoff reconnect, room re-sync, and early SDP/ICE signal buffering (`pendingSignalsRef`) while ICE config loads. | Does not make authorization or media consent decisions. |
| `WebRTCPeerManager` (`src/lib/webrtc-manager.ts`) & `LocalMediaController` (`src/lib/media-permissions.ts`) | Manages `RTCPeerConnection` with Perfect Negotiation (`polite = localUserId < remoteUserId`), `duetbooth-control` DataChannel (`sendDataChannelMessage`, `onDataChannelStateChange`), dynamic `setVideoTrack`/`setAudioTrack` renegotiation, automatic ICE restart, live 2s `pc.getStats()` telemetry, default-off separate camera/mic opt-in, `track.onended` reporting, and synchronous `track.stop()`. | Does not auto-enable camera/mic or leak TURN credentials. |
| `SyncCaptureCoordinator` & Photobooth Engine (`src/lib/photobooth/*` — Live in Phase 5) | Runs on top of the single existing `duetbooth-control` `RTCDataChannel` (and supports local `solo` mode): 12-state capture state machine (`state-machine.ts`), 10-message 16 KB metadata-only `CaptureMessageProtocol` (`protocol.ts`), 4-timestamp NTP-style `ClockOffsetEstimator` (`clock-sync.ts`), no-early-fire `CaptureScheduler` (`scheduler.ts`), `CameraDeviceManager` (`camera-manager.ts`), `PhotoCaptureService` + `PhotoResourceRegistry` (`photo-capture.ts`), and aspect-preserving 8-layout `PhotoCompositionService` (`composition.ts`). | Never transmits raw image binaries over WebSocket or DataChannel; never silently uploads or persists Phase 5 captures; never creates a second WebSocket or permission system. |

### 3.2 Session Lifecycle State Machine (Implemented in Phase 4)
```
                ┌────────────────────┐
                │ invitation_pending │ (TTL: 60s)
                └─────────┬──────────┘
          ┌───────────────┼───────────────────┐
          │ decline/      │ accept            │ TTL elapsed
          │ cancel/block  ▼                   ▼
          │     ┌─────────────────────┐  ┌─────────┐
          │     │ invitation_accepted │  │ expired │
          │     └─────────┬───────────┘  └─────────┘
          │               │ both grant explicit media consent
          │               ▼
          │          ┌─────────┐
          │          │  ready  │
          │          └────┬────┘
          │               │ WebRTC negotiation begins
          │               ▼
          │        ┌────────────┐
          │        │ connecting │
          │        └─────┬──────┘
          │              │ ICE + DTLS + SCTP connected
          │              ▼
          │         ┌───────────┐   transient drop (<=15s)   ┌──────────────┐
          │         │ connected │◄──────────────────────────►│ reconnecting │
          │         └─────┬─────┘                            └──────┬───────┘
          │               │ leave / terminate / block               │ >15s grace
          ▼               ▼                                         ▼
     ┌─────────┐     ┌─────────┐                               ┌────────┐
     │  ended  │     │  ended  │                               │ failed │
     └─────────┘     └─────────┘                               └────────┘
```

### 3.3 Synchronized Dual-Capture Protocol (Implemented in Phase 5, v0.6.0)
1. **Transport Reuse & Payload Discipline:** All dual capture coordination runs exclusively over Phase 4's existing `duetbooth-control` `RTCDataChannel` via strict schema-validated JSON envelopes (`CaptureMessageProtocol`, protocol version `1`, `MAX_CAPTURE_DC_BYTES = 16 KB`, cross-session rejection, bounded duplicate `msgId` deduplication, stale `sequenceId` rejection). Zero second WebSockets and zero image bytes traverse signaling or DataChannel.
2. **NTP-Style Clock-Offset Estimation (`src/lib/photobooth/clock-sync.ts`):** When the DataChannel opens, peers exchange 4-timestamp probes (`capture:clock_ping` / `capture:clock_pong`: `t0, t1, t2, t3`). `ClockOffsetEstimator` maintains a 9-sample rolling window, filters high-RTT outliers (retaining the lowest 60% RTT samples), computes median offset and uncertainty bound (`±ms`), and exposes `evaluateSyncDeviation` against the `250ms` sync threshold.
3. **12-State Capture Machine & Mutual Readiness Gate (`src/lib/photobooth/state-machine.ts`, `sync-coordinator.ts`):**
   - States: `idle → waiting_for_participant → preparing → ready → countdown → capturing → shot_captured → sequence_complete → reviewing → retaking → cancelled | failed`.
   - Separate from session/camera consent, the initiator sends `capture:prepare`, the peer accepts or declines (`capture:prepare_response`), and **both** peers explicitly mark capture readiness (`capture:ready`) before scheduling starts.
4. **No-Early-Fire Coordinated Scheduling (`src/lib/photobooth/scheduler.ts`):**
   - Coordinator computes `scheduledAtCoordMs` (`450ms` delivery lead time for `0s` instant mode; `countdownSeconds * 1000 + 350ms` delivery buffer for `3s`/`5s`/`10s`) and transmits `capture:schedule_shot`.
   - Each peer converts the coordinator timestamp into local time via `ClockOffsetEstimator`, drives countdown tick display (`computeCountdownDisplaySecond`), and re-arms if `setTimeout` wakes early so frames never fire ahead of target. Tracks `visibilitychange` throttling and rejects stale targets (`> 3000ms` late) or duplicate `(sequenceId, shotId, attempt)` keys.
5. **Real Canvas Frame Capture & 8-Layout Composition (`photo-capture.ts`, `composition.ts`):**
   - `PhotoCaptureService` validates live `HTMLVideoElement` readiness (`readyState >= 2`, non-zero intrinsic dimensions, live track) and captures local mirrored frames plus optional live remote WebRTC stream previews onto an offscreen canvas (`toBlob('image/webp')` -> tracked `ObjectURL`, immediately zeroing canvas dimensions).
   - `PhotoCompositionService` renders all 8 layouts from `PHOTOBOOTH_LAYOUTS` using deterministic aspect-preserving cover-crop geometry (`computeCoverCropRect`), rendering side-by-side dual seams when remote video is live or local-only framing when remote camera is off, with graceful placeholders for missing slots.
   - Synchronized individual retakes (`capture:retake_request` / `capture:retake_response`) increment `attempt`, revoke obsolete Object URLs via `PhotoResourceRegistry`, and re-run coordinated scheduling for only the target slot. Disconnects, DataChannel closes, local camera unplugs, or session terminations immediately cancel timers, revoke temporary Object URLs, and transition cleanly to `failed`/`cancelled`.

### 3.4 REST & WebSocket API Surface
- **Auth & Account (Live — Phase 2):** `GET /api/me`, `POST /api/onboarding`, `PATCH /api/me/profile`, `PUT /api/me/interests`, `PATCH /api/me/privacy`, `GET /api/me/blocks`, `DELETE /api/me/blocks/:userId`, `DELETE /api/me`
- **Interests & Discovery (Live — Phases 2–3):** `GET /api/interests`, `GET /api/usernames/check`, `GET /api/profiles/:username`, `GET /api/discover`
- **Connections & Safety (Live — Phase 3):** `GET/POST /api/connection-requests`, `POST /api/connection-requests/:requestId/{accept,decline,cancel}`, `GET /api/connections`, `PATCH /api/connections/:connectionId/favorite`, `DELETE /api/connections/:connectionId`, `POST /api/blocks`, `POST /api/reports`
- **Real-Time Sessions & Signaling (Live — Phase 4):** `GET /api/sessions`, `POST /api/sessions/invitations`, `GET /api/sessions/:sessionId`, `POST /api/sessions/:sessionId/{accept,reject,cancel,join,terminate}`, `PATCH /api/sessions/:sessionId/media-consent`, `GET /api/sessions/:sessionId/ice-config`, and WebSocket `/ws` (`auth`, `ping`/`pong`, `session:join`, `session:leave`, `webrtc:offer`, `webrtc:answer`, `webrtc:ice_candidate`, `webrtc:ice_restart`, `webrtc:connection_state`, plus server-pushed `session:invite`, `session:state`, `session:terminated`, `peer:reconnecting`, `peer:reconnected`)
- **Photobooth & Studio (Live — Phases 5–6; Persistence Live in Phase 7):** Client-side `SyncCaptureCoordinator` + `StudioCanvasRenderer` handing off directly to Phase 7 `POST /api/photos` (with `StudioEditRecipe` + source frames) and re-hydrating saved UUID photos via `GET /api/photos/:photoId`.
- **Private Photo Gallery, Storage & Sharing (Live — Phase 7):** `GET /api/gallery/storage-status`, `POST /api/photos` (bounded multipart streaming, magic-byte validation, idempotency key, rollback on DB failure), `GET /api/photos` (cursor pagination, view/collection/favorite filters), `GET /api/photos/:photoId`, `PATCH /api/photos/:photoId`, `DELETE /api/photos/:photoId` (`200` deleted or `202` `cleanupPending`), `POST /api/photos/:photoId/shares`, `GET /api/photo-shares`, `POST /api/photo-shares/:shareId/{respond,revoke}`, `DELETE /api/photo-shares/:shareId/reference`, `GET /api/media/:assetId` (authenticated streaming), `POST /api/media/:assetId/signed-url` (short-lived `30–900s` signed URL), and `GET /api/media/:assetId/signed` (HMAC-SHA256 fallback signed read).
- **Social Messaging System (Live — Phase 11):**
  - **17 REST Endpoints (`/api/messages/*`):** `GET /api/messages/summary`, `GET /api/messages/conversations`, `POST /api/messages/conversations`, `GET /api/messages/conversations/:conversationId`, `PATCH /api/messages/conversations/:conversationId`, `DELETE /api/messages/conversations/:conversationId`, `GET /api/messages/conversations/:conversationId/messages` (supports `?cursor=`, `?after=`, `?search=`), `POST /api/messages/conversations/:conversationId/messages`, `PATCH /api/messages/conversations/:conversationId/messages/:messageId`, `DELETE /api/messages/conversations/:conversationId/messages/:messageId`, `POST /api/messages/conversations/:conversationId/messages/:messageId/reaction`, `POST /api/messages/conversations/:conversationId/read`, `GET /api/messages/requests`, `POST /api/messages/requests`, and `POST /api/messages/requests/:requestId/{accept,decline,cancel}`.
  - **WebSocket Messaging Extensions (`/ws`):** Client-to-server `message:send`, `message:read`, `message:typing`, `message:typing_stopped`; server-to-client `message:acknowledged`, `message:created`, `message:updated`, `message:deleted`, `message:reaction_updated`, `message:read`, `message:typing`, `message:typing_stopped`, `conversation:updated`, `conversation:unread_updated`, and `message_request:updated`.
  - **Persistence-First Delivery & Sync:** Messages are validated, persisted in Cloud SQL PostgreSQL (with `(conversation_id, sender_id, client_idempotency_key)` deduplication), and acknowledged (`message:acknowledged`) before broadcasting `message:created` to active participant sockets. Clients perform missed-message synchronization via `GET /api/messages/conversations/:id/messages?after=<iso>` on WebSocket reconnect and transparently fall back to REST if the socket is momentarily unavailable.
  - **Private Photo Attachment Access:** `authorizeAssetAccess` (`src/db/gallery-repository.ts`) authorizes active, non-blocked conversation participants strictly for `asset_id` and `thumbnail_asset_id` on active, non-deleted, non-restricted `message_attachments` (never exposing raw `source_asset_ids`). Deleting a photo, blocking a user, or deleting an account immediately transitions affected `message_attachments` to `'deleted'` / `'revoked'`.
- **Activity & Social Feed (Live — Phase 14):**
  - **14 REST Endpoints (`/api/feed*`, `/api/notifications*`):** `GET /api/feed` (`?filter=all|connections|mine`, `?cursor=`, `?limit=`), `POST /api/feed/posts`, `GET /api/feed/posts/:postId`, `PATCH /api/feed/posts/:postId`, `DELETE /api/feed/posts/:postId`, `POST /api/feed/posts/:postId/like`, `DELETE /api/feed/posts/:postId/like`, `GET /api/feed/posts/:postId/comments`, `POST /api/feed/posts/:postId/comments`, `PATCH /api/feed/comments/:commentId`, `DELETE /api/feed/comments/:commentId`, `GET /api/notifications`, `GET /api/notifications/summary`, and `POST /api/notifications/read`.
  - **WebSocket Feed Notification Reuse (`/ws`):** Extends the existing authenticated `SignalingGateway` (`src/server/ws-signaling.ts`) with server-pushed `feed:notification` and `feed:unread_updated` envelopes (zero second WebSocket server).

---

## 4. Photobooth & Creative Studio Rendering Pipeline

### 4.1 Camera Management Strategy (Live in Phases 4–5)
- **Zero Auto-Activation:** `getUserMedia()` is invoked *only* inside a direct user click handler on Camera Setup (`/booth/setup`), Solo Live Booth (`/booth/live`), or an active consented session (`/session/:id`).
- **Unified Device Layer (`CameraDeviceManager` wrapping `LocalMediaController`):** Requests `{ video: { deviceId?, width: { ideal }, height: { ideal }, frameRate: { ideal: 30, max: 30 } }, audio: false }` across `480p`/`720p` (default)/`1080p` presets. Changing the selected camera device while the camera is OFF stores preference without activating hardware; switching while live stops obsolete tracks cleanly and updates the active WebRTC video sender while preserving microphone state.
- **Disconnection Recovery:** Listens to `MediaStreamTrack.onended` and `navigator.mediaDevices.ondevicechange`; if the active camera unplugs mid-session or mid-capture, stops the sequence cleanly (`camera_lost`), shows an inline recovery alert, and lets the user re-enable or switch devices.
- **Track & Memory Cleanup Guarantee:** Component unmount cleanup, Leave Session, Report & Block, and `session:terminated` all synchronously stop local tracks (`track.stop()`), dispose `SyncCaptureCoordinator` timers, and call `PhotoResourceRegistry.revokeAll()` so zero tracks or Blob Object URLs leak.

### 4.2 Two-Tier Filter & Composition Engine
1. **Tier 1 — Live 30/60fps Preview:**
   - Applies native CSS filter string (`brightness()`, `contrast()`, `saturate()`, `sepia()`, `hue-rotate()`, `blur()`) directly to the `<video>` layer (GPU accelerated, minimal battery/CPU impact).
   - Overlays lightweight CSS/Canvas layers for vignette radial gradient, subtle animated/static grain texture, light-leak blend overlay, and frame mask.
2. **Tier 2 — Deterministic High-Res Export & Studio Canvas:**
   - Composites raw cropped/rotated frames into the selected layout geometry (e.g., `1200×3600` for 4-frame strip, `1600×1200` for 2-panel, `1200×1480` for Polaroid).
   - Runs pixel-level transforms (temperature RGB shift, exposure curve, vignette falloff, deterministic seeded grain, cartoon bilateral/posterize pass) on an offscreen `CanvasRenderingContext2D` (or `OffscreenCanvas` / Web Worker when supported so UI never freezes).
   - Renders frame graphics, background texture, vector stickers, text overlays, and film date stamp in exact z-index order.
   - Exports via `canvas.toBlob(cb, mimeType, quality)` — defaults to `image/webp` (0.90) for compact private storage and offers `PNG` / `JPEG` / `WebP` for local download.

### 4.3 Unified Profile & Customization Studio Rendering Architecture (Phase 12 Refinement)
1. **Single Authoritative Renderer (`src/components/profile/UnifiedProfileView.tsx`):**
   - Both the saved user profile (`/profile`, `/u/:username`) and the live Profile Customization Studio (`/settings/profile/customize`) render through `<UnifiedProfileView />` (with `ProfileCanvas.tsx` retained as a backward-compatible re-export). There is **no separate mock preview renderer**.
   - Modular sub-components compose the unified Instagram-style hierarchy inside a single theme-tokenized container (`buildProfileThemeCssVars`):
     - `ProfileHeader.tsx` — custom/preset cover banner with layout-specific heights, interactive or static `DecorationLayer`, approved intro typography/accents, responsive avatar + inline stats (`strips`, `connections`, `sparks`), bio, action buttons, and compact earned-badge pills.
     - `ProfileHighlights.tsx` — theme-aware circular Highlights strip with horizontal scroll on mobile; auto-hides when empty.
     - `ProfileFeaturedShelf.tsx` — optional shelf rendered **only** when configured featured strips, featured albums, or layout-pinned custom notes (`creator` / `editorial`) exist, adapting card geometry across all 5 layouts (`classic`, `editorial`, `scrapbook`, `gallery`, `creator`) with zero empty placeholder boxes.
     - `ProfileTabs.tsx` — theme-aware hairline Instagram tabs (`Strips | Favorites | About` for own profile; `Shared Strips | About` for visitors) with interactive tab switching in both live profiles and Studio preview.
     - `ProfilePhotoGrid.tsx` — responsive 3-column square photo grid (`grid-cols-3`) backed strictly by private `<AuthenticatedMediaImage />` endpoints.
     - `ProfileAboutSections.tsx` — renders enabled, user-ordered information-heavy widgets (`about_me`, `interests`, `favorite_memories`, `profile_stats`, `achievement_badges`, and non-pinned `custom_text`) inside the `About` tab with zero duplication against the Featured Shelf.
2. **Pure Layout & Resolution Engine (`src/lib/profile-layout-engine.ts`):**
   - Decouples theme token mapping, banner height rules, empty-state suppression, Featured Shelf priority ordering, About-tab deduplication, and Studio category-to-tab guidance into deterministic pure functions unit-tested in `src/lib/profile-layout-engine.test.ts`.
3. **Runtime Origin & Native Node.js 22 Boot Parity:**
   - `src/lib/runtime-config.ts` routes Vite dev and local/preview hosts (`localhost`, `127.0.0.1`, `[::1]`, `*.run.app`, `*.scf.usercontent.goog`, `*.googleusercontent.com`, `*.cloudworkstations.dev`) to same-origin `/api/*` and `/ws`, reserving cross-origin `VITE_API_BASE_URL` for split-origin production deployments.
   - Server/DB modules strictly mark TypeScript-only imports with `import type` so `node server.ts` boots cleanly under native Node.js 22 type-stripping (e.g., Render) without transpilation errors.

### 4.10 Phase 13 — Virtual Photo Studio Architecture (`v1.3.0`)
1. **Pure Virtual Studio Engine & Unified Canvas Renderer (`src/lib/virtual-studio/*`):**
   - `types.ts` & `catalog.ts` define 8 curated environments (`neon_studio`, `cozy_room`, `dreamy_pastel`, `vintage_film_room`, `minimal_white_studio`, `sunset_lounge`, `arcade_night`, `seasonal_studio` with 4 seasonal palettes), 7 bounded lighting/atmosphere sliders (`brightness`, `warmth`, `colorTint`, `ambientGlow`, `vignette`, `softEffect`, `environmentIntensity`), 12 curated vector props (`StudioPropArt.tsx`), optional plain-text decorative captions, strict allowlist validators (`validateVirtualStudioConfig`, `validateStudioPresetInput`, `sanitizePlainStudioText`), monotonic revision conflict resolver (`resolveSharedStudioUpdate`), and GPU-accelerated `buildLivePreviewCssFilter`.
   - Honestly distinguishes optical lighting washes, color grading, and framing overlays from camera person-segmentation background removal.
   - `renderer.ts` (`renderVirtualStudioFrame`, `computeStudioStripTheme`) is shared directly by `PhotoCaptureService` (`src/lib/photobooth/photo-capture.ts`) and `PhotoCompositionService` (`src/lib/photobooth/composition.ts`), baking active environment atmospheres, lighting adjustments, vector props, captions, and harmonized strip borders directly into captured outputs before Phase 6 Creative Studio handoff or Phase 7 Private Gallery save.
2. **Dedicated Studio & Shared Dual-Session Sync (`src/pages/VirtualStudioPage.tsx`, `src/pages/SessionPage.tsx`, `src/server/ws-signaling.ts`, `src/db/virtual-studio-repository.ts`):**
   - `/booth/virtual` provides a default-off camera studio with sticky desktop preview, Compare Raw toggle, pointer/touch draggable `VirtualStudioOverlayLayer`, 4-tab `VirtualStudioControlsPanel` (`Scenes`, `Lighting`, `Props`, `Presets`), integrated Phase 5 `PhotoboothCapturePanel`, and Phase 6 Creative Studio handoff.
   - Dual sessions in `SessionPage.tsx` reuse the existing authenticated `/ws` `SignalingGateway` (`session:studio_update` → `session:studio_state`) backed by transactional `FOR UPDATE` revision locking on `sessions.virtual_studio_state` / `sessions.virtual_studio_revision` and REST fallback `GET/PUT /api/sessions/:sessionId/virtual-studio` — no duplicate session system.
   - Owner-scoped private presets persist in Cloud SQL `studio_presets` (`GET/POST /api/studio-presets`, `PATCH/DELETE /api/studio-presets/:presetId`, capped at 24 per user).

#### 4.10.1 Photobooth Simplification & Filter-First Architecture (`v1.3.1`)
1. **Shared Deterministic Filter Pipeline (`src/lib/photobooth/booth-filters.ts`, `src/lib/studio/pixel-processor.ts`, `src/lib/photobooth/photo-capture.ts`):**
   - `applyFilterProfileToRgba` is exported from Phase 6's `src/lib/studio/pixel-processor.ts` and reused directly by `applyBoothFilterToRgba` across 8 curated booth presets (`original`, `natural`, `warm`, `vintage`, `soft`, `vivid`, `bw`, `dreamy`), guaranteeing identical live-to-capture aesthetics with zero duplicated pixel math and zero mutation of Phase 6's 10-preset Studio registry.
   - Live video preview applies GPU-composited `buildBoothFilterCss(selection)` strictly to the `<video>` element (keeping the default-off `"Camera is off"` card untinted). At capture time, `PhotoCaptureService.captureFromVideo` accepts optional `boothFilter` and bakes `applyBoothFilterToRgba` directly onto the offscreen capture canvas before multi-shot layout composition, Creative Studio handoff, or Private Gallery save.
2. **Camera-First, Single-Screen UI & Dual-Session Parity (`src/components/photobooth/BoothFilterStrip.tsx`, `BoothLayoutPicker.tsx`, `PhotoboothCapturePanel.tsx`, `src/pages/PhotoboothPages.tsx`, `src/pages/SessionPage.tsx`, `src/components/layout/AppShell.tsx`):**
   - `PhotoboothLivePage` uses a full-viewport compact shell (`isBoothLiveRoute` in `AppShell.tsx`) so the camera viewfinder, docked 8-filter carousel (`BoothFilterStrip` with optional intensity slider), compact visual layout selector (`BoothLayoutPicker` — mobile strip + slide-up sheet, desktop 2×4 rail), and prominent `Take Photo` shutter fit above the fold on mobile (`390×844` & `360×740`) and desktop (`1440×900`) with `0px` horizontal overflow.
   - `SessionPage.tsx` replaces user-facing Virtual Studio overlays/controls with `BoothFilterStrip` wired into dual-session `PhotoCaptureService` capture options.
3. **Backward Compatibility Preservation (`src/pages/VirtualStudioPage.tsx`):**
   - `/booth/virtual` renders `<PhotoboothLivePage />` directly so legacy links/bookmarks never break. All Phase 13 DB tables/columns (`studio_presets`, `sessions.virtual_studio_*`, `feed_posts.studio_environment_id`), backend endpoints, historical capture metadata rendering (`FeedPostCard.tsx`), and Phase 13 automated tests remain fully intact.

#### 4.10.2 Optional Cute Photo Frames Architecture (`v1.3.2`)
1. **Authoritative Frame Registry & Licensing Abstraction (`src/lib/photobooth/booth-frames.ts`):**
   - Defines 7 entries (`none` / `Original` + 6 planned Sanrio-themed slots: `hello_kitty` / `Red Ribbon`, `my_melody` / `Pink Blossom`, `kuromi` / `Berry Night`, `cinnamoroll` / `Cloud Sky`, `pompompurin` / `Pudding Gold`, `pochacco` / `Mint Sport`).
   - Every themed entry explicitly declares `licensingStatus: 'placeholder'`, `plannedThemeSlot`, `authorizedAssetPath` (`/assets/frames/licensed/<slug>.png`), `licensedAssetUrl`, and optional orientation-specific `licensedAssetUrls` (`portrait`, `landscape`, `square`).
   - `resolveLicensedFrameAssetUrl` automatically routes to orientation-appropriate licensed transparent PNGs once authorized assets are supplied, while `computeNonStretchingOverlayRect` preserves aspect ratio without distorting frame artwork.
   - `FrameAssetCache` bounds cached `HTMLImageElement` instances (LRU) and supports explicit `.dispose()` cleanup on unmount to prevent memory leaks.
2. **1:1 Live Preview, Capture & Multi-Photo Composition Parity (`BoothFrameOverlay.tsx`, `photo-capture.ts`, `composition.ts`):**
   - `<BoothFrameOverlay />` renders the active frame on a DPR-scaled transparent `<canvas>` (`ResizeObserver`, zero continuous animation loop, canvas reset on `'none'`/unmount) using the exact same `renderBoothFrameOnCanvas` function invoked during capture and strip export.
   - `PhotoCaptureService.captureFromVideo` first encodes a temporary in-memory `unframedBlob` (filter baked, frame unbaked) and then renders `renderBoothFrameOnCanvas` onto the captured canvas for `frame.blob` so individual shots genuinely bake in both filter and frame.
   - `PhotoCompositionService.compose` reads `unframedBlob` when present (revoking its temporary Object URL in `try/finally`), cover-crops into each layout slot, and invokes `renderBoothFrameOnCanvas` at exact slot dimensions `(dx, dy, dw, dh)` across all 8 layouts (portrait & landscape, solo & dual) paired with harmonious `computeFrameStripTheme` strip paper styling so corner motifs are never clipped or stretched.
3. **Compact Selector & Lightweight Metadata Persistence (`BoothFrameStrip.tsx`, `PhotoboothPages.tsx`, `SessionPage.tsx`, `StudioPage.tsx`, `src/lib/gallery.ts`):**
   - Solo `/booth/live` and Dual `/session/:id` integrate a compact `Filters | Frames` switcher directly inside the docked capture deck with miniature framed thumbnails, `Original` (No Frame), and a mobile `All frames` bottom sheet.
   - Only lightweight validated metadata (`boothFrameId`, `boothFilterId`) is persisted inside `photos.edit_recipe` (`jsonb`, validated via `validateEditRecipePayload` in `src/lib/gallery.ts`), requiring zero database migrations and keeping all binaries strictly in private Supabase Storage (`duet-booth`). Studio handoff sets outer `frameId: 'none'` when a booth frame is already baked in to prevent double-framing.

### 4.11 Phase 14 — Activity & Social Feed Architecture (`v1.4.0`)
1. **Pure Feed Domain & Keyset Pagination (`src/lib/feed.ts`, `src/lib/feed.test.ts`):**
   - Decouples audience validation (`connections_only | everyone | only_me`), plain-text caption & comment validation (`<= 500` chars, strict HTML/script markup rejection), opaque base64url keyset cursor encoding/decoding (`(createdAt, id)`), 15-minute comment edit-window evaluation, deduplicated notification key construction (`buildNotificationDedupKey`), and viewer authorization helpers (`canViewerSeeFeedPost`, `canPublishPostAudience`) into deterministic pure functions (8/8 unit tests).
2. **Transactional Feed Repository & Batched Zero-N+1 Queries (`src/db/feed-repository.ts`):**
   - `listFeedPosts` executes indexed keyset queries excluding deleted/restricted posts, deleted/restricted underlying `photos`, and bidirectionally blocked authors; hydrates author profiles, batched `viewerHasLiked` flags, and recent connection activity events in O(1) batched queries with zero duplicate rows across pagination or refresh.
   - `createFeedPost` enforces explicit photo ownership, active non-deleted/non-restricted photo status, dual-capture co-participant consent (`DUAL_CONSENT_REQUIRED`), hidden-profile `'everyone'` restriction (`HIDDEN_PROFILE_PUBLIC_POST_DISALLOWED`), and automatically extracts `studioEnvironmentId` from `photos.editRecipe.virtualStudio.environmentId`.
   - `setPostLikeState`, `createPostComment`, `updatePostComment`, and `deletePostComment` maintain server-authoritative `like_count` and `comment_count` inside PostgreSQL transactions, emit deduplicated `feed_notifications` (`ON CONFLICT (dedup_key) DO NOTHING`, respecting `activity_notifications_enabled`, never notifying self or blocked users), and push live updates via `SignalingGateway.emitFeedNotification` / `emitFeedUnreadUpdated`.
3. **Live Private Media Re-Authorization & Safety Integration (`src/db/gallery-repository.ts`, `src/db/safety-repository.ts`, `src/db/profile-customization-repository.ts`):**
   - `authorizeAssetAccess` dynamically re-checks `feed_posts` visibility (active post, active photo, audience match, zero bidirectional blocks, non-hidden author profile) before streaming `primary_asset_id` / `thumbnail_asset_id` via `/api/media/:assetId` — raw `source_asset_ids` and storage keys are never exposed.
   - Blocking a user immediately hides posts/comments/media and purges cross-user `feed_notifications` (`purgeFeedNotificationsBetweenUsers`); deleting a photo cascades/invalidates feed posts immediately; `POST /api/reports` and `ModerationPage.tsx` inspect and enforce `feed_post` and `post_comment` targets (`restrict_post`, `restore_post`, `restrict_comment`, `restore_comment`) with audit logging.

### 4.12 Phase 15 — Admin Dashboard & Platform Management Architecture (`v1.5.0`)
1. **Strict Server-Side Admin RBAC & Pure Domain Validation (`src/lib/admin.ts`, `src/lib/safety.ts`, `src/server/middleware/auth.ts`, `src/db/repository.ts`):**
   - `evaluateAdminAccess` and Express `requireAdmin` enforce `role === 'admin'`, `accountStatus === 'active'`, `ageVerified18Plus === true`, `onboardingCompleted === true`, and `ageVerificationStatus !== 'underage_blocked'`. Unauthenticated requests return `401`, while members, moderators (`role === 'moderator'`), and restricted/disabled accounts receive `403 ADMIN_FORBIDDEN` and emit `'admin_access_denied'` into `safety_audit_events`.
   - `ADMIN_BOOTSTRAP_EMAILS` auto-promotion in `upsertUserFromAuth` verifies both `emailVerified === true` and `user.accountStatus === 'active'`, preventing disabled accounts from self-restoring through bootstrap claims.
   - `evaluateAdminRoleChangePermission` and `evaluateAdminAccountActionPermission` deterministically block self-demotion, self-disable, demoting/disabling the last active administrator, and restoring underage-blocked accounts.
2. **Zero-N+1 Transactional Cloud SQL Admin Repository & 11 Protected Endpoints (`src/db/admin-repository.ts`, `src/server/app.ts`, `server.ts`):**
   - Reuses the existing 36-table Cloud SQL schema with **zero database migrations**. All overview, user directory, staff list (`DISTINCT ON` last recorded staff action), moderation summary, privacy-conscious analytics (`7d`/`30d`/`90d` series from real `users`, `connections`, `sessions`, `photos`, `feed_posts`, and non-deleted `messages` counts only — zero message body or private gallery inspection), and read-only `safety_audit_events` queries use parameterized Drizzle SQL aggregates.
   - Role and account-status mutations (`POST /api/admin/staff/:userId/role`, `POST /api/admin/users/:userId/disable`, `POST /api/admin/users/:userId/restore`) acquire PostgreSQL transactional advisory lock `pg_advisory_xact_lock(hashtext('duetbooth:admin:role_and_status'))`, record `moderation_actions` and `safety_audit_events`, and on disable immediately terminate active sessions (`terminateAllActiveSessionsForUser`), disconnect active `/ws` sockets (`4003`), and evict cached Firebase ID tokens (`invalidateUserTokenCache`).
   - All 11 `/api/admin/*` endpoints set `Cache-Control: private, no-store`, enforce `requireAuth, requireAdmin`, apply sliding-window read/mutation rate limiters, and serve strictly secret-free health diagnostics (`buildAdminSystemHealthReport`, never exposing credentials, DSNs, keys, or raw env vars).
3. **Code-Split `/admin/*` Workspace Connected to `/moderation` (`src/pages/admin/*`, `src/router/routes.ts`, `src/App.tsx`, `src/components/layout/AppShell.tsx`):**
   - `AdminDashboard` is lazily loaded via `React.lazy()` into a dedicated Vite chunk (`AdminDashboard-*.js`), keeping admin UI code out of public and standard member bundles.
   - Separate `ShellKind = 'admin'` renders `AdminShell` (desktop sidebar, breadcrumb bar, mobile slide-over drawer, Warm Studio Light / Darkroom Capture Mode toggle, quick navigation to `/moderation` without replacing it, and Return to DuetBooth) across 7 routes (`/admin`, `/admin/users`, `/admin/staff`, `/admin/moderation`, `/admin/analytics`, `/admin/health`, `/admin/audit`).
   - `<AdminDashboard key={accountBundle?.account.id ?? 'admin'} />` clears all client-side admin state immediately on account switch, while `AppShell.tsx` shows the Admin Dashboard link exclusively to active administrators.

---

## 5. Performance Budgets & Reliability Targets

| Metric | Target | Enforcement Strategy |
| --- | --- | --- |
| Initial App Bundle (gzipped) | `< 250 KB` initial route | Route-level `React.lazy()` code-splitting (Studio, Gallery, Settings, AdminDashboard lazy-loaded). |
| Live Camera Preview Frame Rate | `>= 30 fps` on mid-range laptop/phone | Default 720p@30fps cap; GPU CSS filters during preview; no per-frame `getImageData` in live loop. |
| Synchronized Capture Skew | `<= 150 ms` between peers | Clock-offset sync via RTT measurement + server-scheduled capture epoch. |
| Photo Export Latency (4-strip) | `< 800 ms` | Offscreen canvas composition + bounded max export dimensions (`<= 2400px` long edge). |
| WebSocket Reconnect Recovery | `< 3 s` automatic | Exponential backoff with jitter (`500ms → 1s → 2s → 4s`), full session state resync on reconnect, idempotent event handlers. |
| Database Query Latency (p95) | `< 100 ms` | Indexed joins, isolated `photo_assets` table (never `SELECT *` blobs during gallery list queries), `pg.Pool` connection pooling. |

---

## 6. Testing & Quality Assurance Strategy

1. **Unit Tests (`node:test` via `tsx --test`):**
   - Compatibility matching engine (interest overlap, cohort isolation, block exclusion).
   - Session state machine transitions, TTL expirations, and consent gates.
   - Filter math, layout geometry calculators, Virtual Photo Studio catalogs/validators/conflict resolution (`virtual-studio.test.ts`), and undo/redo history reducer.
   - Input validation schemas, runtime origin resolution, profile customization catalogs/badges, unified profile layout engine (`profile-layout-engine.test.ts`), feed domain & cursor/privacy/notification helpers (`feed.test.ts`), Admin RBAC/validators/health builders (`admin.test.ts`), router coverage (`routes.test.ts`), and rate limiter logic.
2. **Integration Tests:**
   - Express API route authorization checks (401 unauthenticated, 403 cross-user private photo/profile/preset/post/admin access, 403 moderator-on-admin rejection, 403 minor-adult cross-cohort attempt, 409 revision conflict, 429 rate-limit response) across 11 live Cloud SQL suites (`api`, `social`, `session`, `gallery`, `safety`, `qa-regression`, `messaging`, `profile-customization`, `virtual-studio`, `feed`, `admin-api`).
   - WebSocket signaling handshake, room isolation, real-time messaging, shared Virtual Studio sync & late-join resync, live feed notification delivery (`feed:notification`, `feed:unread_updated`), immediate WS eviction on admin account disable, and synchronized countdown event ordering.
3. **Browser & E2E Tests (Playwright):**
   - Full UI journeys on desktop (`1440×900`) and mobile (`390×844`), including Studio preview vs saved profile visual parity, `/booth/live` filter/frame capture, `/feed` + Privacy Center Light/Darkroom QA, and `/admin/*` unauth/moderator gate & 7-route responsive verification.
   - Camera permission & capture pipeline verified using Chromium's `--use-fake-device-for-media-stream` + `--use-fake-ui-for-media-stream` (real `MediaStream` API path, zero mocked app logic).
   - Two-context dual-session test verifying invite -> accept -> consent -> synchronized countdown -> leave/block termination.

---

## 7. Risk Assessment & Mitigations

| Risk | Severity | Likelihood | Mitigation |
| --- | --- | --- | --- |
| **Symmetric NAT / Corporate Firewall blocking WebRTC P2P** | High | Medium | Support configurable TURN credentials via env vars; detect ICE failure state (`failed`/`disconnected`), run ICE restart, and show clear network guidance + graceful fallback to async co-op/solo mode without hanging. |
| **Browser Camera Permission Denied or Hardware Unplugged** | High | High | Never auto-call `getUserMedia`; provide explicit pre-flight wizard, per-browser permission recovery guide, `devicechange` listeners, and seamless camera switcher. |
| **Thermal Throttling / Lag on Consumer Devices During Live Filters** | Medium | High | Cap default capture at 720p@30fps; strictly use CSS/GPU filters for live preview and run heavy pixel passes (cartoon/grain) only on still capture or debounced studio edits. |
| **Unauthorized Access to Private Photos or Dual-Session Likeness** | Critical | Low (with controls) | Private-by-default DB records, zero public URLs, server-side ownership & co-participant consent checks on `/api/media/:id`, mandatory dual-consent before saving dual captures. |
| **Age-Cohort Bypass / Abuse in Discovery** | Critical | Medium | Mandatory server-side age verification at onboarding, immutable cohort column enforced at DB query layer on every discovery/invite query, rate limiting, instant Report & Block session kill-switch. |
| **Clock Drift Causing Out-of-Sync Dual Captures** | Medium | Medium | Measure client-server RTT offset before scheduling; transmit server UTC target timestamp; prefer uploading each peer's crisp local capture frame for final merge. |
| **Cloud SQL Connection Pool Exhaustion Under Bursts** | Medium | Low | Object-method `pg.Pool` with `max: 10`, lazy connections (zero startup probes/retry loops), indexed queries, and separated `photo_assets` table. |
