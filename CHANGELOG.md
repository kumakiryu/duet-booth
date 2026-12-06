# Changelog

All notable changes to **DuetBooth** will be documented in this file.

## [1.5.0 — Admin Dashboard & Platform Management] — 2026-12-05

### Added
- **Server-Side Admin RBAC & Domain Logic (`src/lib/admin.ts`, `src/lib/safety.ts`, `src/server/middleware/auth.ts`, `src/db/repository.ts`):**
  - Exported `isAdminRole(role)` in `src/lib/safety.ts` and built pure deterministic RBAC evaluators (`evaluateAdminAccess`, `evaluateAdminRoleChangePermission`, `evaluateAdminAccountActionPermission`), input/pagination/date/range validators, `maskEmailForAdminDisplay`, and secret-free `buildAdminSystemHealthReport` (`ADMIN_APP_VERSION = '1.5.0'`) in `src/lib/admin.ts`.
  - Added strict `requireAdmin` Express middleware requiring an authenticated, `role === 'admin'`, `accountStatus === 'active'`, `ageVerified18Plus === true`, `onboardingCompleted === true`, non-underage-blocked user; rejects unauthenticated callers (`401`), ordinary members (`403 ADMIN_FORBIDDEN`), moderators (`403 ADMIN_FORBIDDEN`), and restricted/disabled accounts while logging `'admin_access_denied'` to `safety_audit_events`.
  - Hardened `ADMIN_BOOTSTRAP_EMAILS` auto-promotion in `upsertUserFromAuth` to verify `user.accountStatus === 'active'` in addition to verified Firebase email claims.
- **Transactional Cloud SQL Admin Repository & 11 Protected API Endpoints (`src/db/admin-repository.ts`, `src/server/app.ts`, `server.ts`):**
  - Implemented parameterized, zero-N+1 Drizzle queries over existing Cloud SQL tables (zero database schema migration required): `getAdminOverview`, `listAdminUsers`, `getAdminUserDetail`, `executeAdminAccountAction`, `listAdminStaff`, `updateAdminUserRole`, `getAdminModerationSummary`, `getAdminAnalytics`, and `listAdminAuditLogs`.
  - Protected role and account-status mutations with PostgreSQL transactional advisory lock `pg_advisory_xact_lock(hashtext('duetbooth:admin:role_and_status'))` to prevent concurrent demotion or disabling of the last active administrator, prevent self-demotion/self-disable, enforce 18+ eligibility on restore, record `moderation_actions` & `safety_audit_events`, and immediately terminate active WebSocket sessions, database sessions, and cached auth tokens (`invalidateUserTokenCache`) on disable.
  - Mounted 11 admin endpoints under `/api/admin/*` (`overview`, `users`, `users/:userId`, `users/:userId/disable`, `users/:userId/restore`, `staff`, `staff/:userId/role`, `moderation/summary`, `analytics`, `health`, `audit-logs`) with `requireAuth`, `requireAdmin`, `Cache-Control: private, no-store`, and dedicated read/mutation sliding-window rate limiters.
- **Dedicated Lazy-Loaded Admin Dashboard UI (`src/pages/admin/*`, `src/router/routes.ts`, `src/App.tsx`, `src/components/layout/AppShell.tsx`):**
  - Added separate `/admin` shell (`ShellKind = 'admin'`) and 7 routes (`/admin`, `/admin/users`, `/admin/staff`, `/admin/moderation`, `/admin/analytics`, `/admin/health`, `/admin/audit`) code-split into a dedicated lazy-loaded chunk (`AdminDashboard-*.js`, completely excluded from public/member bundles) while preserving `/moderation` intact.
  - Built `AdminShell` (desktop sidebar, breadcrumb header, mobile slide-over drawer, Warm Studio Light / Darkroom Capture Mode toggle, Return to DuetBooth, Moderation Console link, Sign Out), `AdminChart` (zero-dependency SVG chart strictly rendering real Cloud SQL series with honest empty states), `AdminOverviewSection`, `AdminUsersSection`, `AdminStaffSection`, `AdminModerationSection`, `AdminAnalyticsSection`, `AdminHealthSection`, and `AdminAuditLogsSection`.
  - Keyed `<AdminDashboard key={accountBundle?.account.id ?? 'admin'} />` in `src/App.tsx` so account switching immediately resets all administrative UI state, and gated the **Admin Dashboard** navigation link in `AppShell.tsx` strictly to active administrators.

### Verified
- **Unit & Live Cloud SQL / Express / WebSocket Regression Tests:** Added `src/lib/admin.test.ts` (6 tests), updated `src/router/routes.test.ts` (5 tests), and added `src/server/admin-api.test.ts` (18 security, RBAC, last-admin, self-change, token-cache/WS-eviction, analytics, secret-free health, and audit scenarios). Full repository test suite: **208/208 automated `node:test` tests passing across 41 test files (0 fail, 0 skipped)**.
- **Build, Code-Splitting & TypeScript Lint:** `npm run build` and `npm run lint` (`tsc --noEmit`) passed with `0` errors; verified `AdminDashboard-*.js` is cleanly lazy-loaded outside the main entrypoint chunk.
- **Authenticated Desktop (`1440×900`) & Mobile (`390×844`) Chromium Verification:** Verified unauthenticated auth gate, moderator rejection on `/admin` + hidden Admin nav link, active admin navigation across all 7 `/admin/*` routes in Warm Studio Light and Darkroom Capture Mode, `0px` horizontal overflow on desktop and mobile, `0` console errors, Round 1 → Round 2 visual polish fixes (`AdminAuditLogsSection` filter bar date wrapping and `AdminHealthSection` card alignment), and clean deletion of all temporary QA accounts (`0` leftover QA rows in Cloud SQL).

---

## [1.3.2 — Licensed Sanrio Frames & Expanded Studio Borders] — 2026-12-02

### Added
- **User-Supplied Licensed Sanrio Transparent PNG Frame Assets (`public/assets/frames/licensed/*.png`, `src/lib/photobooth/booth-frames.ts`):**
  - Converted all 6 user-provided licensed Sanrio JPG frame assets into clean transparent-center PNG overlays (`hello-kitty.png`, `my-melody.png`, `kuromi.png`, `cinnamoroll.png`, `pompompurin.png`, `pochacco.png`) with solid character fills and unobstructed center photo windows.
  - Activated all 6 themed entries in `BOOTH_FRAMES` (`licensingStatus: 'licensed'`, official display names, `licensedAssetUrl`, coordinated strip palettes) with aspect-safe whole-frame placement (`computeAspectSafeFramePlacement`) so corner characters are never sliced off across portrait, square, or landscape slots.
  - Rendered the real transparent Sanrio PNG artwork directly in `<BoothFrameStrip />` thumbnails and live preview overlays.
- **Expanded Creative Studio Frames (`src/lib/studio/types.ts`, `src/lib/studio/frames.ts`, `src/lib/studio/recipe.ts`, `src/lib/studio/handoff-store.ts`, `src/lib/studio/renderer.ts`, `src/components/studio/StudioToolPanels.tsx`, `src/pages/StudioPage.tsx`):**
  - Added non-destructive **Character Photo Frames (6)** inside Creative Studio's **Frames** tab (`updateBoothFrame`), using clean `unframedBlob` handoff so users can add, swap, or clear any of the 6 Sanrio character frames on captured, uploaded, or sample photos after capture (with legacy baked-frame protection for old flattened gallery saves).
  - Expanded Studio **Output & Strip Borders** (`FRAME_PRESETS`) from **8 → 14** Canvas-rendered border styles by adding **Pastel Gingham** (`pastel_gingham`), **Lilac Checker** (`kawaii_checker`), **Y2K Chrome** (`y2k_sparkle`), **Scrapbook Lace** (`scrapbook_lace`), **Sakura Bloom** (`cherry_blossom`), and **Starry Night** (`starry_midnight`) with matching Canvas 2D artwork and styled selector swatches.

### Verified
- **Full Automated Regression Suite:** **176/176 automated `node:test` tests passing (0 fail, 0 skipped)** including updated `booth-frames.test.ts` (disk asset & aspect-safe placement checks) and `studio.test.ts` (14 output frames + non-destructive `updateBoothFrame` checks).
- **Build & TypeScript Lint:** `npm run build` and `npm run lint` (`tsc --noEmit`) passing with `0` errors.
- **Authenticated Chromium Visual QA:** Verified live booth desktop (`1440×900`) Hello Kitty preview & all 6 PNG thumbnails, Creative Studio non-destructive Cinnamoroll + Pastel Gingham and Kuromi + Starry Night compositions, and mobile (`390×844`) Darkroom Pochacco preview with `0` console errors and `0px` horizontal overflow.

---

## [1.3.2 — Cute Photo Frames] — 2026-12-02 (Sanrio-Themed Frame Collection)

### Added
- **Optional Cute Photo Frame Registry & Shared Canvas 2D Renderer (`src/lib/photobooth/booth-frames.ts`, `src/lib/photobooth/booth-frames.test.ts`):**
  - Added 7 frame entries: `Original / No Frame` (`none`) plus 6 planned themed slots — Hello Kitty (`hello_kitty` / `Red Ribbon`), My Melody (`my_melody` / `Pink Blossom`), Kuromi (`kuromi` / `Berry Night`), Cinnamoroll (`cinnamoroll` / `Cloud Sky`), Pompompurin (`pompompurin` / `Pudding Gold`), and Pochacco (`pochacco` / `Mint Sport`).
  - **Strict IP & Licensing Honesty:** Zero copyrighted Sanrio characters are scraped, traced, or imitated. Every themed slot carries explicit metadata (`plannedThemeSlot`, `licensingStatus: 'placeholder'`, `authorizedAssetPath: '/assets/frames/licensed/<slug>.png'`, `licensedAssetUrl: null`, `licensedAssetUrls: null`) and renders clearly identified original decorative placeholder frames until authorized transparent PNG assets are provided.
  - Built pure transparent-center geometry (`computeBoothFrameGeometry` guaranteeing an unobstructed center window across portrait, landscape, square, and all 8 layouts), orientation-aware licensed PNG routing (`resolveLicensedFrameAssetUrl`), non-stretching aspect-preserving rect calculation (`computeNonStretchingOverlayRect`), coordinated strip paper themes (`computeFrameStripTheme`), bounded LRU `FrameAssetCache` with `.dispose()`, and shared `renderBoothFrameOnCanvas` — 8/8 new unit tests passing.
- **Live Preview Overlay & Compact Horizontal Frame Selector (`src/components/photobooth/BoothFrameOverlay.tsx`, `src/components/photobooth/BoothFrameStrip.tsx`):**
  - Added DPR-scaled transparent `<BoothFrameOverlay />` rendering via the exact same `renderBoothFrameOnCanvas` pipeline used for final captures/exports (zero continuous animation loop; releases backing canvas memory on `'none'` or unmount).
  - Added compact horizontal `<BoothFrameStrip />` with miniature framed thumbnails, `Original` (No Frame) option, short 1-word labels, active ring, and mobile `All frames` bottom-sheet modal (`Optional · Original placeholder styles`).

### Changed
- **Seamless Filter + Frame Capture, Multi-Photo Composition & Studio/Gallery Integration (`src/lib/photobooth/types.ts`, `src/lib/photobooth/photo-capture.ts`, `src/lib/photobooth/composition.ts`, `src/lib/studio/types.ts`, `src/lib/studio/handoff-store.ts`, `src/lib/gallery.ts`, `src/pages/StudioPage.tsx`, `src/components/photobooth/PhotoboothCapturePanel.tsx`, `src/pages/PhotoboothPages.tsx`, `src/pages/SessionPage.tsx`):**
  - Added compact `Filters | Frames` segmented tabs directly inside the existing photobooth deck on solo `/booth/live` and dual `/session/:id` (keeping `Open Booth → Choose Layout → Pick Filter → Choose Frame (optional) → Take Photo` above the fold without vertical scrolling or Virtual Studio clutter).
  - Updated `PhotoCaptureService` to store a temporary in-memory `unframedBlob` before baking the selected frame onto `frame.blob`, enabling `PhotoCompositionService` to cover-crop each shot cleanly and render the frame at exact non-stretched pixel dimensions `(dx, dy, dw, dh)` on every slot across all 8 layouts (solo & dual).
  - Preserved lightweight validated `boothFrameId` / `boothFilterId` metadata inside `photos.edit_recipe` (`src/lib/gallery.ts`, zero DB migrations, zero binaries in Cloud SQL) and prevented Studio double-framing when handing off framed booth captures (`frameId: 'none'`).

### Fixed
- **Round 1 → Round 2 Chromium Visual Polish (`src/pages/PhotoboothPages.tsx`, `src/lib/photobooth/booth-frames.ts`):**
  - Centered the live active filter/frame pill inside the top inner margin (`top-[8%] left-1/2 -translate-x-1/2`) whenever a frame is active so top-left corner ornaments remain 100% unobstructed on desktop and mobile.
  - Refined `drawCrescentMoon` in `booth-frames.ts` using an exact arc + smooth quadratic curve so the `Berry Night` top-right crescent renders crisply inside rounded mobile viewports.

### Verified
- **Full Automated Regression Suite:** **176/176 automated `node:test` tests passing (0 fail, 0 skipped)** across all unit and live Cloud SQL/Express/WS suites (8 new `booth-frames.test.ts` tests + gallery `edit_recipe` frame/filter validation tests + all 168 prior tests).
- **Build & TypeScript Lint:** `npm run build` and `npm run lint` (`tsc --noEmit`) passed with `0` errors.
- **Authenticated Chromium Synthetic-Camera QA (Rounds 1 & 2):** Verified `/booth/live` across desktop (`1440×900` Warm Studio Light & Darkroom Capture Mode) and mobile (`390×844` + `All frames` bottom sheet) with synthetic `<canvas>.captureStream(15)` video — confirming camera default-OFF privacy, live transparent-center frame overlay, Warm + Red Ribbon landscape `2 Side` strip baking, Soft + Cloud Sky Darkroom portrait `4 Strip` baking, Studio handoff, Original deselect, `0` console errors, `0px` horizontal overflow, and `0` leftover QA rows in Cloud SQL.
- **Honest Limitations:** Zero official Sanrio licensed artwork assets are currently bundled (all 6 slots use clearly identified original placeholder frames ready for drop-in); physical webcam and physical mobile device hardware remain unverified in the headless Linux container; live remote Supabase Storage bucket probe awaits `SUPABASE_SERVICE_ROLE_KEY`.

---

## [1.3.1 — Photobooth UX Refinement] — 2026-12-01 (Filter-First Photobooth Experience)

### Added
- **Curated 8-Filter Booth Engine (`src/lib/photobooth/booth-filters.ts`, `src/lib/photobooth/booth-filters.test.ts`, `src/lib/studio/pixel-processor.ts`):**
  - Exported shared `applyFilterProfileToRgba` from Phase 6's deterministic RGBA pixel processor (`src/lib/studio/pixel-processor.ts`) so booth captures reuse the exact Studio pixel math without duplication or modifying Phase 6's 10-preset registry.
  - Added 8 curated real-time booth filters (`Original`, `Natural`, `Warm`, `Vintage`, `Soft`, `Vivid`, `Black & White`, `Dreamy`) with instant GPU CSS preview (`buildBoothFilterCss`), optional bounded intensity (`0–100%`), safe fallback handling, and captured-frame pixel baking inside `PhotoCaptureService` (`src/lib/photobooth/photo-capture.ts`) — 5/5 new unit tests passing.
- **Filter Carousel & Compact Visual Layout Picker (`src/components/photobooth/BoothFilterStrip.tsx`, `src/components/photobooth/BoothLayoutPicker.tsx`):**
  - Built horizontal scrollable `BoothFilterStrip` with live-filtered miniature portrait swatches, short filter labels, active highlight ring, and optional unobtrusive intensity slider toggle (`booth-filter-tune-btn`).
  - Built compact visual `BoothLayoutPicker` supporting all 8 `PHOTOBOOTH_LAYOUTS` with crisp short labels (`2 Strip`, `2 Side`, `3 Strip`, `2×2 Grid`, `4 Strip`, `3 Editorial`, `4 Collage`, `6 Story`), horizontal thumbnail strip + slide-up bottom sheet on mobile (`variant="strip"`), and 2×4 grid rail on desktop (`variant="grid"`).

### Changed
- **Camera-First, Filter-First Photobooth Redesign (`src/pages/PhotoboothPages.tsx`, `src/components/layout/AppShell.tsx`, `src/components/photobooth/PhotoboothCapturePanel.tsx`):**
  - Redesigned `/booth/live` into a full-viewport, camera-centric single screen (`Open booth → Choose layout → Pick filter → Take photo`) where the live camera preview, 8-filter strip, layout selector, and prominent `Take Photo` shutter button are all visible above the fold on mobile (`390×844` & `360×740`) and desktop (`1440×900`) without scrolling.
  - Simplified `/booth` hub into a clean 2-card launcher (**Solo Photobooth** + **Booth with a Friend**) and visual 8-layout grid; removed the `Virtual Studio` tab from the Photobooth sub-navigation (now `Photobooth`, `Live Booth`, `Camera Setup`).
  - Updated user-facing booth copy across `PhotoboothCapturePanel.tsx` and `PhotoboothPages.tsx` to short, friendly phrases (`"Choose a layout."`, `"Pick a filter."`, `"Waiting for your friend..."`, `"Your photo is ready!"`, `Take Photo`, `Ready`, `Retake`, `Keep Photo`, `Try Again`).
- **Retired User-Facing Virtual Studio Controls While Preserving Backward Compatibility (`src/pages/VirtualStudioPage.tsx`, `src/pages/SessionPage.tsx`, `src/pages/FeedPage.tsx`, `src/components/feed/FeedComposerModal.tsx`):**
  - Removed virtual environments, neon/themed rooms, props, draggable overlays, lighting sliders, and atmosphere panels from user-facing photobooth and dual-session screens; replaced dual-session Virtual Studio controls in `SessionPage.tsx` with `BoothFilterStrip` + live filter capture baking.
  - Routed `/booth/virtual` directly to `<PhotoboothLivePage />` for URL compatibility and updated Feed empty-state CTAs from `"Open Virtual Studio"` to `"Open Photobooth"` (`/booth/live`).
  - Preserved all existing database tables/columns (`studio_presets`, `sessions.virtual_studio_*`, `feed_posts.studio_environment_id`), backend routes, historical saved captures, historical Feed scene badges, and Phase 13 tests untouched.

### Fixed
- **Round 1 → Round 2 Mobile & Desktop Visual QA Polish (`src/pages/PhotoboothPages.tsx`, `src/components/photobooth/BoothLayoutPicker.tsx`):**
  - Adjusted mobile live-booth stage height (`h-[calc(100dvh-11.5rem)]`) so `Take Photo` sits cleanly above the fixed mobile bottom nav (`bottom: 781px <= 788px` at `390×844`; `677px <= 684px` at `360×740`).
  - Wrapped the header `"With a Friend"` button cleanly for desktop/tablet (`hidden sm:block`) and hid redundant mobile controls so the mobile top bar reads `"Photobooth · 2×2 Grid · Warm"` without truncation.
  - Scoped live CSS filter preview strictly to the `<video>` element so the `"Camera is off"` card and `"Turn On Camera"` button remain crisp and untinted when `Black & White` or other filters are active.
  - Mapped all 8 exact `PhotoboothLayoutId` keys to short names and balanced the desktop right rail cleanly.

### Verified
- **Full Automated Regression Suite:** **168/168 automated `node:test` tests passing (0 fail, 0 skipped)** across all unit and live Cloud SQL/Express/WS integration suites (5 new `booth-filters.test.ts` tests + all 163 existing tests).
- **Build & TypeScript Lint:** `npm run build` and `npm run lint` (`tsc --noEmit`) passed with `0` errors.
- **Authenticated Chromium Visual & Responsive QA (Rounds 1 & 2):** Verified `/booth`, `/booth/live`, and `/booth/virtual` across mobile (`390×844`, `360×740`) and desktop (`1440×900`) in Warm Studio Light and Darkroom Capture Mode with `0` console errors, `0px` horizontal overflow, all 4 core booth elements above the fold, zero Virtual Studio controls, and `0` leftover QA rows in Cloud SQL.
- **Honest Limitations:** Physical webcam hardware is unavailable in the headless Linux container; live remote Supabase Storage bucket probe awaits `SUPABASE_SERVICE_ROLE_KEY`.

---

## [1.4.0 — Phase 14] — 2026-12-01 (Activity & Social Feed)

### Added
- **Phase 14 Cloud SQL PostgreSQL Schema (`src/db/schema.ts`, `src/db/bootstrap.sql`, `src/db/bootstrap.ts` — 36 Live Tables):**
  - Added 5 normalized Activity & Social Feed tables with strict foreign keys, `CHECK` constraints, keyset/dedup indexes, and cascade deletes: `feed_posts` (`audience IN ('connections_only','everyone','only_me')`, `caption <= 500`, `capture_mode IN ('solo','dual')`, optional `studio_environment_id`, `moderation_status`, server-maintained `like_count`/`comment_count`), `post_reactions` (`UNIQUE (post_id, user_id)`), `post_comments` (`body_text 1..500`, optional `parent_comment_id`, `edited_at`, `moderation_status`), `feed_activity_events` (`post_published | album_shared | profile_updated`), and `feed_notifications` (`UNIQUE (dedup_key)`, `CHECK (recipient_user_id <> actor_user_id)`).
  - Extended `privacy_preferences` with `show_activity_in_feed` and `activity_notifications_enabled`; extended `reports` with `post_id`, `comment_id`, and `reports_target_type_v3_check` (`'feed_post'`, `'post_comment'`); extended `moderation_actions` with `target_post_id`, `target_comment_id`, and `moderation_actions_type_v2_check` (`'restrict_post'`, `'restore_post'`, `'restrict_comment'`, `'restore_comment'`).
  - Synchronized idempotent `bootstrap.sql` and `bootstrap.ts` across all 36 tables.
- **Pure Feed Domain Module (`src/lib/feed.ts`, `src/lib/feed.test.ts`):**
  - Implemented audience & filter validators, plain-text caption/comment validators (`<= 500` chars, strict HTML/script rejection), opaque base64url keyset cursor encoding/decoding, 15-minute comment edit-window checks, notification deduplication keys, and viewer authorization helpers (8/8 unit tests passing).
- **Transactional Feed Repository, 14 REST Endpoints, `/ws` Reuse & Live Media/Safety Integration (`src/db/feed-repository.ts`, `src/db/gallery-repository.ts`, `src/db/safety-repository.ts`, `src/db/profile-customization-repository.ts`, `src/server/ws-signaling.ts`, `src/server/app.ts`):**
  - Added 14 authenticated REST endpoints (`GET /api/feed`, `POST/GET/PATCH/DELETE /api/feed/posts[/:postId]`, `POST/DELETE /api/feed/posts/:postId/like`, `GET/POST /api/feed/posts/:postId/comments`, `PATCH/DELETE /api/feed/comments/:commentId`, `GET /api/notifications`, `GET /api/notifications/summary`, `POST /api/notifications/read`) protected by `requireAuth`, `requireAdultOnboarded`, `requireActiveUnrestricted`, and 3 sliding-window rate limiters (`feedPostRateLimiter`, `feedCommentRateLimiter`, `feedReactionRateLimiter`).
  - Enforced explicit-only publishing from owned private gallery strips, dual-capture co-participant consent (`DUAL_CONSENT_REQUIRED`), hidden-profile `'everyone'` post guard (`HIDDEN_PROFILE_PUBLIC_POST_DISALLOWED`), Virtual Studio `studioEnvironmentId` extraction from `photos.editRecipe`, batched zero-N+1 `viewerHasLiked` resolution, and live `/api/media/:assetId` feed re-authorization.
  - Extended existing authenticated `/ws` `SignalingGateway` with `feed:notification` and `feed:unread_updated` pushes; wired immediate cross-user feed notification purge on block (`purgeFeedNotificationsBetweenUsers`) and post/comment inspection & restriction enforcement in `ModerationPage.tsx`.
- **Activity Feed UI & Cross-Feature Wiring (`src/pages/FeedPage.tsx`, `src/components/feed/*`, `src/components/layout/AppShell.tsx`, `src/router/routes.ts`, `src/components/gallery/PhotoDetailModal.tsx`, `src/pages/HomePage.tsx`, `src/pages/SettingsPages.tsx`, `src/components/social/ProfileDetailModal.tsx`, `src/pages/ModerationPage.tsx`):**
  - Built responsive `/feed` workspace (`FeedPage.tsx`, `FeedComposerModal`, `FeedPostCard`, `FeedNotificationsPanel`) with `All | Connections | My Posts` filters, manual Refresh, cursor Load More, authenticated media rendering, Virtual Studio scene chips, likes, threaded comments with 15-minute edits, and contextual post/comment reporting.
  - Added `Feed` to primary navigation (9 destinations while preserving 4 `mobilePrimary` items + More = 5 mobile columns) with live `/ws` unread notification badge, added **Post to Feed** handoff in `PhotoDetailModal.tsx`, added editorial Activity Feed entry strip in `HomePage.tsx`, and added **Activity & Feed Privacy** switches (`showActivityInFeed`, `activityNotificationsEnabled`) in Privacy Center (`/settings/privacy`).
- **Automated Integration Suite (`src/server/feed.test.ts`):**
  - Added 16-scenario live Cloud SQL + Express + `/ws` + private media integration suite covering explicit publishing, Virtual Studio metadata preservation, audience & hidden-profile enforcement, dual-capture consent, cursor pagination zero-duplication, likes/comments/replies/15m edits, notification dedup & WS delivery, bidirectional block & notification purge, photo-deletion removal, post/comment reporting & moderation restriction/restoration, rate limits, and `DELETE /api/me` cascade.

### Fixed
- **Virtual Studio Metadata Extraction (`src/db/feed-repository.ts`):** Fixed `createFeedPost` to read `photoRow.editRecipe` (Drizzle column) rather than `editPayload`, preserving `studioEnvironmentId` on published Virtual Studio captures.
- **Profile Customization Activity Hook (`src/db/profile-customization-repository.ts`):** Fixed variable reference (`themeId` / `layoutId`) inside `recordConnectionActivityEvent` caught by the full regression suite.
- **Feed Empty-State Card Hierarchy (`src/pages/FeedPage.tsx`):** Removed redundant outer `<Surface>` wrapper around `<EmptyState>` spotted during Round 1 Chromium visual QA.

### Verified
- **Full Automated Regression Suite:** **163/163 automated tests passing across all test files (0 fail, 0 skipped)** + native Node.js 22 server module import (`NODE22_IMPORT_OK`).
- **Build & TypeScript Lint:** `npm run build` and `npm run lint` (`tsc --noEmit`) passed with `0` errors.
- **Authenticated Chromium Visual & Responsive QA (Rounds 1 & 2):** Verified `/home`, `/feed`, `Share a Memory` composer modal, `Activity Notifications` panel, and `/settings/privacy` across desktop (`1440×900`) & mobile (`390×844`) in Warm Studio Light and Darkroom Capture Mode with `0` console errors, `0px` horizontal overflow, and `0` leftover QA rows in Cloud SQL.
- **Honest Limitations:** Live remote Supabase Storage bucket probe (`duet-booth`) remains untested in this preview container (`SUPABASE_SERVICE_ROLE_KEY` unset; authenticated feed media delivery/revocation exercised via `LocalPrivateDiskStorageAdapter` in `src/server/feed.test.ts`); physical webcam hardware is unavailable in headless Linux.

---

## [1.3.0 — Phase 13] — 2026-12-01 (Virtual Photo Studio)

### Added
- **Phase 13 Cloud SQL PostgreSQL Schema (`src/db/schema.ts`, `src/db/bootstrap.sql`, `src/db/bootstrap.ts` — 31 Live Tables):**
  - Added `studio_presets` table (`user_id` FK `ON DELETE CASCADE`, `CHECK` constraints on `name` length `1..60`, 8 curated `environment_id`s, and 8 `layout_id`s, plus index `(user_id, updated_at)`).
  - Extended `sessions` with `virtual_studio_state JSONB NULL` and `virtual_studio_revision INTEGER NOT NULL DEFAULT 0` for server-authoritative shared dual-session studio synchronization.
  - Synchronized idempotent `bootstrap.sql` / `bootstrap.ts` across all 31 tables.
- **Pure Virtual Studio Engine & Unified Canvas Capture Renderer (`src/lib/virtual-studio/*`, `src/lib/photobooth/photo-capture.ts`, `src/lib/photobooth/composition.ts`):**
  - Implemented 8 curated virtual environments (`Neon Studio`, `Cozy Room`, `Dreamy Pastel`, `Vintage Film Room`, `Minimal White Studio`, `Sunset Lounge`, `Arcade Night`, and `Seasonal Studio` with 4 configurable palettes: `Spring Bloom`, `Summer Sun`, `Autumn Amber`, `Winter Frost`), honestly framed as optical lighting washes, color grading, and framing overlays rather than camera person-segmentation.
  - Added 7 real-time lighting/atmosphere sliders (`brightness`, `warmth`, `colorTint`, `ambientGlow`, `vignette`, `softEffect`, `environmentIntensity`), 12 curated vector props (`StudioPropArt.tsx`) with drag/resize/rotate/z-order/opacity controls, optional plain-text decorative captions (`Editorial`, `Neon`, `Film`, `Script`), strict allowlist validators (`validateVirtualStudioConfig`, `validateStudioPresetInput`), monotonic revision conflict resolver (`resolveSharedStudioUpdate`), GPU-accelerated preview filter (`buildLivePreviewCssFilter`), and unified Canvas renderer (`renderVirtualStudioFrame`, `computeStudioStripTheme`).
  - Integrated Virtual Studio baking directly into `PhotoCaptureService.captureFromVideo` and `PhotoCompositionService.compose`, preserving full Phase 6 Creative Studio handoff and Phase 7 Private Gallery save compatibility.
- **Owner-Scoped Presets API & Shared Dual-Session `/ws` Sync (`src/db/virtual-studio-repository.ts`, `src/server/app.ts`, `src/server/ws-signaling.ts`, `src/lib/session.ts`):**
  - Added 6 authenticated REST endpoints (`GET/POST /api/studio-presets`, `PATCH/DELETE /api/studio-presets/:presetId`, `GET/PUT /api/sessions/:sessionId/virtual-studio`) with rate limiting (`studioPresetRateLimiter`, `studioSyncRateLimiter`), strict allowlist validation, owner-only isolation (`404` on cross-user access), participant + bidirectional block checks, and transactional `FOR UPDATE` revision locking (`409 STUDIO_REVISION_CONFLICT`).
  - Extended existing authenticated `/ws` `SignalingGateway` with `session:studio_update` → `session:studio_state` broadcast and automatic late-join/reconnect resync on `session:join`.
- **Dedicated Virtual Photo Studio UI & Dual Session Integration (`src/pages/VirtualStudioPage.tsx`, `src/components/virtual-studio/*`, `src/pages/SessionPage.tsx`, `src/pages/PhotoboothPages.tsx`, `src/router/routes.ts`, `src/App.tsx`):**
  - Built `/booth/virtual` (`VirtualStudioPage.tsx`) featuring default-off camera privacy, sticky desktop live preview, Compare Raw toggle, pointer/touch draggable `VirtualStudioOverlayLayer`, 4-tab `VirtualStudioControlsPanel` (`Scenes`, `Lighting`, `Props`, `Presets`), private Cloud SQL preset CRUD, integrated Phase 5 `PhotoboothCapturePanel`, and Phase 6 Creative Studio handoff.
  - Added collapsible **Shared Virtual Studio** panel inside `ActiveSessionRoomView` (`SessionPage.tsx`) syncing both peers live over `/ws` while keeping each participant's camera/mic opt-in strictly independent.
- **Automated Unit & Live Integration Tests (`src/lib/virtual-studio/virtual-studio.test.ts`, `src/server/virtual-studio.test.ts`):**
  - Added 8 pure unit tests + full live Cloud SQL/Express/WS integration test covering private preset CRUD, XSS/external-prop rejection, cross-user IDOR isolation, dual-session WS/REST sync, `409` revision conflict, non-participant `403`, reconnect resync, and `DELETE /api/me` cascade cleanup.

### Verified
- **Full Automated Test Suite:** **153/153 tests passing across all 31 test files (0 fail, 0 skipped)** via `tsx --test` + native Node.js 22 server module import (`NODE22_NATIVE_IMPORT_OK`).
- **Build & TypeScript Lint:** `npm run build` and `npm run lint` (`tsc --noEmit`) passed with `0` errors.
- **Authenticated Chromium Visual & Responsive Verification:** Verified `/booth` and `/booth/virtual` across desktop (`1440×900`) and mobile (`390×844`) in Warm Studio Light and Darkroom Capture Mode (default-off camera, `Seasonal Studio` → `Autumn Amber`, 2 props + film caption, Cloud SQL preset save → cross-session reload persistence → load → delete, QA account deletion cleanup) with `0` console errors and `0px` horizontal overflow; caught and fixed desktop sticky preview pinning, header `Reset` alignment, desktop/mobile tab label truncation, and compact mobile Camera-off card layout.

---

## [1.2.1 — Phase 12 Refinement] — 2026-11-30 (Unified Instagram-Style Profile & Customization Studio)

### Added
- **Pure Unified Profile Layout Engine (`src/lib/profile-layout-engine.ts`, `src/lib/profile-layout-engine.test.ts`):**
  - Added deterministic resolution helpers shared across saved profiles and the Customization Studio: `resolveHeaderEarnedBadges`, `isCustomTextPinnedToShelf`, `resolveFeaturedShelfSections` (zero empty placeholders across all 5 layouts), `resolveAboutTabWidgets` (deduplicates pinned Custom Text notes and hides empty Favorite Memories), `shouldShowHighlightsRow`, `getRecommendedPreviewTabForStudioCategory`, `buildProfileThemeCssVars`, `getProfilePatternStyle`, `getProfileCardRadiusClass`, `getWidgetAppearanceStyle`, and `getBannerHeightClass` (5/5 unit tests passing).
- **Modular Unified Instagram-Style Profile Component Architecture (`src/components/profile/`):**
  - Created 7 focused, reusable components sharing one theme-tokenized container: `UnifiedProfileView.tsx`, `ProfileHeader.tsx`, `ProfileHighlights.tsx`, `ProfileFeaturedShelf.tsx`, `ProfileTabs.tsx`, `ProfilePhotoGrid.tsx`, and `ProfileAboutSections.tsx`.
  - Refactored `ProfileCanvas.tsx` into a thin backward-compatible re-export of `UnifiedProfileView` (eliminating duplicate preview/profile renderers).

### Changed
- **1:1 Studio Preview & Saved Profile Parity (`src/pages/ProfilePage.tsx`, `src/pages/ProfileCustomizePage.tsx`):**
  - Refactored `ProfilePage.tsx` to render exclusively through `<UnifiedProfileView />`, routing About-tab sections through the user's actual enabled/ordered widget configuration rather than a separate hardcoded layout.
  - Refactored `ProfileCustomizePage.tsx` to render `<UnifiedProfileView />` using the user's real private gallery strips/highlights/favorites (`/api/photos?limit=36`, warm cache + eligible fallback), interactive clickable preview tabs (`Strips | Favorites | About`), smart category-to-tab switching (`widgets`/`badges` → `About`), and identical empty-section suppression (eliminating empty `"0 strips"` placeholder boxes in Studio).
- **Production Runtime & Bootstrap Hardening (`src/db/profile-customization-repository.ts`, `src/db/bootstrap.sql`, `src/db/bootstrap.ts`, `src/lib/runtime-config.ts`, `src/lib/runtime-config.test.ts`):**
  - Marked 9 type-only imports in `profile-customization-repository.ts` with `type` so native Node.js 22 type-stripping (`node server.ts`) boots cleanly without `SyntaxError`.
  - Synchronized `src/db/bootstrap.sql` and `src/db/bootstrap.ts` idempotently with all 30 Phase 1–12 tables, Phase 11 `privacy_preferences` columns, and `photo_assets_category_v2_check` (`'profile_banner'`).
  - Hardened `src/lib/runtime-config.ts` so Vite dev and Google preview hosts (`localhost`, `127.0.0.1`, `[::1]`, `*.run.app`, `*.scf.usercontent.goog`, `*.googleusercontent.com`, `*.cloudworkstations.dev`) always use same-origin `/api/*` and `/ws`.

### Verified
- **Full Automated Test Suite:** **144/144 tests passing across all 29 test files (0 fail, 0 skipped)** (`86` core unit tests + `34` nested unit tests + `24` live Cloud SQL HTTP/WS integration tests), plus native Node.js 22 server module import (`node -e "import('./src/server/app.ts')"`).
- **Build & TypeScript Lint:** `npm run build` and `npm run lint` (`tsc --noEmit`) passed with `0` errors.
- **Authenticated Chromium Visual & Responsive Verification:** Verified end-to-end registration → onboarding → `/profile` → `/settings/profile/customize` → configuring `Lavender Dream` theme, `Creator` layout, `Lavender Mist` preset banner, and pinned `"Studio Hours"` custom note → Mobile preview frame → Save Changes → hard reload on `/profile` (desktop `1440×900` & mobile `390×844` including `About` tab deduplication) → Reset to Defaults (`warm_studio` + `classic`) → QA account cleanup, with `0` console errors and `0px` horizontal overflow.

---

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
