# DuetBooth — Engineering Backlog (TODO)

**Current Status:** Phase 10 (Production Readiness & Deployment Verification) Complete & Verified at v1.1.0.

---

## Phase 0 — Finalized Decisions (Resolved)
- [x] **Decision 1 (Age Policy):** **18+ Only** for initial launch with server-side age assurance.
- [x] **Decision 2 (Database & Auth Stack):** **Cloud SQL (PostgreSQL) + Drizzle ORM + Firebase Authentication (Google Sign-In + Email/Password)**.
- [x] **Decision 3 (Private Media Storage):** PostgreSQL metadata/ownership/permissions/recipes + **private object storage** via swappable `MediaStorageAdapter` (no primary BYTEA blob storage in PostgreSQL).
- [x] **Decision 4 (TURN Relay):** STUN + configurable server-side environment-based TURN with diagnostics and graceful failure handling.
- [x] **Decision 5 (Brand & Theme):** **DuetBooth** (*"Meet through shared sparks. Capture the moment together."*) with **Warm Studio Light (default)** and **Darkroom Capture Mode**.

---

## Phase 1 — Foundation (Completed)
- [x] Configure Google Fonts (*Outfit*, *Plus Jakarta Sans*, *JetBrains Mono*) and Tailwind v4 design tokens (`Warm Studio Light` & `Darkroom Capture Mode`).
- [x] Build zero-dependency client-side router covering all 16 screens + 404 fallback with `node:test` coverage.
- [x] Build responsive application shells (`LandingHeader`, `AppShell` with 7-item nav + tablet/mobile drawer + compact mobile bar, `AuthShell`, `PageHeader`).
- [x] Build reusable UI primitives (`Button`, `Surface`, `Input`, `Textarea`, `Select`, `Switch`, `Tabs`, `Modal`, `Toast`, `Alert`, `Skeleton`, `EmptyState`, `StudioImage`).
- [x] Implement app-level and route-level `ErrorBoundary` and `Suspense` loading skeletons.
- [x] Verify unit tests, production build, lint, and desktop/mobile/darkroom browser rendering.

---

## Phase 2 — Authentication, Onboarding, Profiles & Cloud SQL Persistence (Completed)
- [x] Provision Cloud SQL (PostgreSQL) instance (`ai-studio-fe770920`, `asia-southeast1`) & Firebase Auth OAuth configuration (`oval-graph-w40px`).
- [x] Define Drizzle schema (`src/db/schema.ts`), `src/db/drizzle.config.ts`, lazy `pg.Pool` (`src/db/index.ts`), and push Phase 2 schema migration (`users`, `profiles`, `interests`, `user_interests`, `privacy_preferences`, `blocks`).
- [x] Seed curated `interests` catalog (24 interests across 7 categories; `photo_layouts`, `filters`, and `stickers` catalogs schedule with Phases 5–6).
- [x] Build `server.ts` & `src/server/*` Express backend with Firebase Admin ID token verification (`createRequireAuth`), 18+ age-verification guard (`requireAdultOnboarded`), and `users` upsert.
- [x] Implement live Registration, Login (Google Sign-In + Email/Password + Password Recovery + Logout), 4-step 18+ Onboarding, Profile & Interests CRUD, Settings persistence, Privacy Center controls, Blocked Users management, and confirmed Account Deletion (`DELETE /api/me`).
- [x] Add automated unit tests (`src/lib/validation.test.ts`) and live Cloud SQL PostgreSQL HTTP integration tests (`src/server/api.test.ts`).

## Phase 3 — Social Discovery & Mutual Connections (Completed)
- [x] Deploy `connection_requests`, `connections`, and `reports` tables in Cloud SQL PostgreSQL with canonical ordering, partial unique pending index, self-action checks, and cascade deletes.
- [x] Implement deterministic compatibility scoring, sorting, cursor pagination, and request transition logic (`src/lib/discovery.ts`) with full `node:test` unit coverage (`src/lib/discovery.test.ts`).
- [x] Implement `/api/discover` with strict 18+ enforcement, visibility filtering, search/category/booth/intent filtering, and bidirectional block exclusion.
- [x] Implement `/api/connection-requests/*`, `/api/connections/*`, `/api/blocks`, and `/api/reports` with advisory pair locks for simultaneous-request race safety, 14-day request expiration, favorites, and block-independent removal.
- [x] Wire Discover, Connections, Connection Requests, Profile Detail, Block, and Report modals to live APIs and verify with live Cloud SQL integration tests (`src/server/social.test.ts`).

## Phase 4 — Real-Time Sessions & WebRTC Transport (Completed)
- [x] Deploy `sessions`, `session_invitations`, `session_participants` (with DB-level media consent `CHECK`), and `session_events` tables in Cloud SQL PostgreSQL.
- [x] Attach `ws` WebSocket server to Express HTTP server on port 3000 (`/ws`) with HTTP upgrade `Origin` validation, 5s first-frame Firebase ID token verification, duplicate-socket supersede (`4009`), heartbeat RTT, 15s reconnect grace, and graceful shutdown.
- [x] Implement decoupled `SignalingGateway`, 9-state session lifecycle engine (`src/lib/session.ts`), transactional `session-repository.ts`, authenticated `/api/sessions/:id/ice-config` serving STUN + RFC 8489 HMAC-SHA1 server-only TURN credentials, and instant block/report/account-deletion session kill-switch.
- [x] Implement client `SignalingProvider`, `SignalingClient` (auto-reconnect, heartbeat, room re-sync), `LocalMediaController` (default-off separate camera/mic opt-in + synchronous `track.stop()`), and `WebRTCPeerManager` (Perfect Negotiation, `duetbooth-control` DataChannel, dynamic track renegotiation, ICE restart, live `getStats()` diagnostics).
- [x] Wire Sessions Hub (`/session/preview`), Active Session Room (`/session/:id`) with 4-dimension status strip, `SessionInviteModal`, `IncomingInviteBanner`, timeout handling, Leave Session, and Report & Block kill-switch; verify with 33/33 automated `node:test` tests and real two-browser-context Chromium WebRTC verification.

## Phase 5 — Digital Photobooth Engine (Completed — v0.6.0)
- [x] Add `camera` and `microphone` frame permissions to `metadata.json` (completed in Phase 4).
- [x] Implement `SyncCaptureCoordinator` (4-timestamp NTP clock-offset estimation, 12-state machine, 16 KB metadata-only `CaptureMessageProtocol`, no-early-fire `CaptureScheduler`, mutual readiness gate, synchronized retakes, and disconnect/camera-loss aborts) reusing Phase 4's `duetbooth-control` `RTCDataChannel` plus local `solo` mode.
- [x] Build real explicit-permission `CameraDeviceManager` & `/booth/setup` (`enumerateDevices`, `480p`/`720p`/`1080p`, mirror toggle, live switching without mic drop, `devicechange` hot-plug & `track.onended` recovery, denied-permission guide, zero auto-activation).
- [x] Build live Dual-Participant (`/session/:id`) & Solo (`/booth/live`) Photobooth with all 8 authoritative layouts (`PHOTOBOOTH_LAYOUTS` + `LayoutPreviewGraphic`), synchronized `0s`/`3s`/`5s`/`10s` countdowns, multi-shot capture, real Canvas layout composition (`PhotoCompositionService`), shot review, synchronized individual retake, and complete track/ObjectURL cleanup (`PhotoResourceRegistry`).
- [x] Add 15 unit & paired-channel integration tests (`src/lib/photobooth/photobooth.test.ts`, 48/48 total Phase 1–5 tests passing) and verify end-to-end with two-browser-context Chromium WebRTC + synthetic fake-device streams across desktop/mobile Light & Darkroom themes.

## Phase 6 — Creative Studio (Filters, Frames, Stickers, Editor) (Completed — v0.7.0)
- [x] Implement deterministic RGBA Filter Engine (10 distinct functional presets + adjustable intensity + 8 fine-tune adjustment sliders with live preview and reset).
- [x] Implement 8 Canvas-rendered Frames & Borders (with configurable thickness & captions), 12 original Vector Stickers + 16 Emoji, Text Overlays, and 5-format Date Stamps with interactive drag/resize/rotate/z-order/duplicate/delete.
- [x] Build Creative Photo Editing Studio (`StudioPage`, `StudioCanvasStage`, `StudioToolPanels`, `ExportPreviewModal`) with global & per-slot Crop & 90° Rotate, non-destructive 8-Layout Switching, 50-step Undo/Redo stack + keyboard shortcuts, confirmed Reset, seamless Phase 5 Dual & Solo handoff (`StudioHandoffStore`), and full-resolution Export Preview (`PNG`/`JPEG`/`WebP`).
- [x] Add 8 Phase 6 unit tests (`src/lib/studio/studio.test.ts`, 56/56 total Phase 1–6 tests passing) and verify end-to-end in real Chromium across desktop/mobile Light & Darkroom themes.

## Phase 7 — Photo Gallery & Private Object Storage Sharing (Completed — v0.8.0)
- [x] Deploy Phase 7 Cloud SQL PostgreSQL tables (`photo_assets`, `photos`, `photo_shares`, `photo_consents`, `photo_cleanup_jobs`) while keeping Cloud SQL as the sole relational database (zero image binaries or signed URLs in PostgreSQL).
- [x] Implement swappable `MediaStorageAdapter` (`SupabaseMediaStorageAdapter` targeting private bucket `duet-booth` on project `hxfccpadsbunynignbwn` with fail-closed `public === false` bucket verification + transient retry + rollback, `GcsMediaStorageAdapter`, dev-only path-confined `LocalPrivateDiskStorageAdapter`, and fail-closed startup validation).
- [x] Implement bounded multipart upload (`<= 10 MB`), magic-byte & intrinsic dimension validation (`PNG`/`JPEG`/`WebP`), unpredictable storage keys, idempotency keys, authenticated `/api/media/:assetId` streaming, and short-lived (`30–900s`) signed URLs.
- [x] Implement explicit Save Consent, Mutual & Dual-Participant Share Consent (`pending_consent` → `active`), instant share revocation (including on `POST /api/blocks`, `POST /api/reports` with `alsoBlock`, and `DELETE /api/me` media purge), and permanent photo deletion with durable `photo_cleanup_jobs`.
- [x] Wire My Gallery (`/gallery` with All Private, Saved Sessions, Favorites, Shared With Me, Consent Requests, Collections, cursor Load More, Lightbox Detail, Download, Re-open in Studio with recipe/source hydration, Share, Revoke, Delete) plus Save to Gallery modals from Dual Booth, Solo Booth, and Creative Studio.

## Phase 8 — Safety, Moderation & Trust Systems Completion (Completed — v0.9.0)
- [x] Upgrade Cloud SQL PostgreSQL schema to 20 live tables (`moderation_actions`, `safety_audit_events`, and standing/moderation/evidence columns on `users`, `photos`, and `reports`).
- [x] Implement sliding-window rate limiters across reports, connection requests, discovery, blocks, account mutations, moderation actions, and WebSocket signaling (`WS_RATE_LIMITED`).
- [x] Wire full Report & Safety Center confidential reporting, reporter-scoped history, contextual session & shared-media reporting, peer-scoped `alsoBlock` termination, and restricted staff-only Moderation & Security Audit Console (`/moderation`) with strict server-side RBAC.
- [x] Verify end-to-end 18+ safeguards, RBAC guardrails, media restriction (including active signed-URL invalidation), account restriction/suspension/disable/reinstate lifecycle, confirmed account deletion purge, audit sanitization, and rate limits via 84/84 automated tests and Chromium verification.

## Phase 9 — Full-System Quality Assurance & End-to-End Verification (Completed — v1.0.0)
- [x] Run full deterministic `node:test` unit, security, API, WebSocket, and live Cloud SQL integration suites across Phases 1–9 (including new `src/server/qa-regression.test.ts`).
- [x] Harden `ADMIN_BOOTSTRAP_EMAILS` (Firebase `email_verified === true` enforcement + `admin_role_bootstrapped` audit event), `POST /api/onboarding` protected-field guard, `DELETE /api/me/blocks/:blockedUserId` UUID validation, `PUT /api/me/interests` rate-limit parity, signed-media `evaluateAccountStanding` parity, and honest `202` partial-failure reporting on `DELETE /api/me`.
- [x] Audit Cloud SQL PostgreSQL live schema (20 tables, zero `BYTEA` columns, all FK/CHECK/partial-unique indexes verified) and purge leftover `photo_cleanup_jobs` test rows.
- [x] Improve UI polish & accessibility (`Modal.tsx` `useId()` + Tab focus trap + mobile height scroll, `AppShell.tsx` mobile drawer focus/scroll lock, gallery card moderation status label, upload 60s timeout, stale Phase 7/8 UI copy removed) and verify desktop (`1440×900`), tablet (`768×1024`), and mobile (`390×844`) Light & Darkroom rendering in headless Chromium with 0 console errors.
- [x] Configured gitignored server-side `.env` for Supabase Storage (`duet-booth`) and verified live private bucket privacy (`isPrivate: true`), public URL rejection (`400`), private upload/head/download, short-lived signed URL fetch, and cleanup deletion; physical webcam/microphone hardware & external TURN relay remain **NOT TESTED** in headless Linux container.

## Phase 10 — Production Readiness & Deployment Verification (Completed — v1.1.0)
- [x] Remove all AI-generated image assets and replace with interactive studio viewfinder, live print layout sheet, and dual-theme studio previews (`LandingPage.tsx`, `AuthShell.tsx`).
- [x] Add pure production readiness evaluator, defensive HTTP security headers (preserving Google Sign-In popups and iframe previews), request tracing (`X-Request-Id`), and secret-redacting structured error logging (`src/lib/production-readiness.ts`, `src/lib/production-readiness.test.ts`).
- [x] Add `/api/ready` readiness probe, graceful PostgreSQL pool teardown (`closeDatabasePool()`), process-level sanitized error hooks (`server.ts`, `src/server/app.ts`, `src/db/index.ts`), TURN env slots in `render.yaml`, and `PRODUCTION_RUNBOOK.md`.
- [x] Verify production `npm run build`, `npm run lint`, client bundle secret/asset isolation, real `NODE_ENV=production node server.ts` boot + `/api/health` + `/api/ready` + `SIGTERM` graceful shutdown, and desktop/mobile Chromium rendering.
