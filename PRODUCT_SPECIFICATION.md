# DuetBooth — Product Specification (Phase 0)

**Version:** 1.4.0 + v1.3.2 Cute Photo Frames (Sanrio-Themed Frame Collection on Filter-First Photobooth)  
**Status:** Approved — Phases 0–14 + v1.3.1 Filter-First Photobooth + v1.3.2 Cute Photo Frames Complete & Verified (Phase 15+ NOT Started; Awaiting Next Authorization)  
**Product Name:** DuetBooth  
**Tagline:** *Meet through shared sparks. Capture the moment together.*

---

## 1. Product Vision & Identity

### 1.1 Vision Statement
**DuetBooth** is a modern digital photobooth and interest-based social discovery platform that turns meeting compatible people into a creative, playful, and safe shared ritual. Instead of replicating the cold grid of a video-conferencing tool or the unsafe chaos of anonymous stranger roulette, DuetBooth centers every interaction around intentional compatibility matching, explicit mutual consent, and collaborative photo creation.

### 1.2 Core Experience Loop
```
DISCOVER ──► CONNECT ──► CAPTURE ──► CUSTOMIZE ──► SAVE ──► SHARE
```
1. **Discover:** Browse curated, interest-matched people with transparent compatibility indicators and strict safety/age boundaries.
2. **Connect:** Send or accept mutual connection requests and structured booth session invitations with explicit consent before any camera activates.
3. **Capture:** Enter a synchronized digital photobooth with live camera previews, dual-participant framing, synchronized countdowns, and multi-shot capture.
4. **Customize:** Refine captured frames in a dedicated Photo Editing Studio with live filters, fine-grained color adjustments, frames, stickers, captions, and layout switching.
5. **Save:** Store final compositions and non-destructive edit recipes in a private-by-default personal gallery (requiring mutual approval for dual-participant captures).
6. **Share:** Export high-resolution strips/prints locally or share inside the platform strictly with approved connections when all depicted participants consent.

### 1.3 Product Identity & Visual Direction
- **Personality:** Modern, tactile, playful, editorial, expressive, and trustworthy.
- **Visual Metaphor:** Contemporary analog-meets-digital photo studio (crisp paper stock, film-strip proportions, warm tactile shutter button, clean gallery typography) paired with warm social profiles.
- **Color Palette (Approved Design Tokens):**
  - **Warm Studio Light (Default):** Warm alabaster studio canvas (`#F8F7F4`), pure card surface (`#FFFFFF`), secondary tonal paper (`#F1EFEA`), deep charcoal ink (`#141416`), muted stone secondary text (`#57534E`), warm hairline borders (`#E5E2DC`), **Shutter Cinnabar** primary accent (`#E11D48`), **Booth Cobalt** live-session accent (`#2563EB`), **Consent Emerald** verification accent (`#059669`).
  - **Darkroom Capture Mode (Alternative Theme):** Deep neutral darkroom (`#0E0F12`), elevated surface (`#16181D`), subtle control surface (`#1E2027`), hairline border (`#2A2D36`), primary ink (`#F4F4F5`), muted ink (`#A1A1AA`), luminous shutter accent (`#F43F5E`), and optical letter-spacing compensation (`+0.01em`) to prevent screen glare during webcam capture and ensure color accuracy in the Photo Editor.
- **Typography (2+1 System):** Expressive geometric display face (**Outfit**) paired with a clean readable UI sans (**Plus Jakarta Sans**) and a monospace film-stamp face (**JetBrains Mono**) for countdown timers, date stamps, and tabular metrics.
- **Anti-Patterns Explicitly Avoided:** Generic video-call dark grids, anonymous "Next!" roulette buttons, cluttered neon gradients, static pill badge clutter, hidden privacy controls, or automatic webcam activation.

---

## 2. Target Audience & Safety Boundaries

| User Segment | Core Needs | Platform Safeguards |
| --- | --- | --- |
| **Social Creators & Friends (18+)** | Fun, memorable photo strips with friends or new interest-matched acquaintances. | Synchronized dual-booth capture, rich frames/stickers, instant high-res export. |
| **Interest-Driven Connectors (18+)** | Meeting people who share music, film, art, gaming, or lifestyle hobbies without awkward cold calls. | Transparent interest overlap scoring, mutual connection requests, structured booth activities. |
| **Privacy-Conscious Users (18+)** | Creative camera experiences without worrying about secret recordings or unauthorized photo leaks. | Explicit camera/mic opt-in, no auto-recording, private-by-default gallery, dual-consent save/share rules. |

> **Finalized Age Policy Boundary (18+ Only):** DuetBooth launches strictly as an **18+ platform**. Mandatory Date-of-Birth age assurance runs during onboarding and is validated server-side. Users under 18 are blocked from accessing social discovery, connection invitations, or photobooth sessions.

---

## 3. Feature Specification (Modules A–L)

### Module A — User Accounts & Profiles
- **Authentication:** Secure account sign-in/registration and logout with session token verification on every protected endpoint.
- **Onboarding Wizard:** Multi-step guided setup:
  1. Age assurance (Date of Birth validation & cohort assignment).
  2. Identity setup (Display Name, unique `@username`, optional avatar upload/crop, short personal intro).
  3. Interest selection (minimum 3 interests across curated categories).
  4. Connection preferences & default privacy posture review.
- **Profile Customization:** Edit display name, username (rate-limited changes), profile photo, personal bio (max 280 chars), interest tags (up to 15), and connection preferences (preferred booth modes, availability status, interest match threshold).
- **Visibility & Privacy Controls:**
  - Profile visibility: `Eligible Discovery`, `Connections Only`, or `Hidden`.
  - Online status visibility: `Visible to Connections & Discovery`, `Connections Only`, or `Appear Offline`.
  - Allow session invites from: `Connections Only` (default) or `Compatible Discovery Matches`.
- **Blocked Users Management:** View blocked accounts and unblock if desired; blocking immediately terminates active sessions, removes connections, and hides both users from each other across discovery and search.
- **Account Deletion:** Multi-step confirmed account deletion that revokes active auth sessions, purges private profile PII, removes private gallery photos, and anonymizes/removes participant references per retention policy.
- **Private Data Isolation:** Email address, birth date, auth provider identifiers, block lists, and moderation metadata are never serialized in public profile or discovery payloads.

### Module B — Social Discovery
- **Interest Taxonomy:** Structured categories (Photography & Film, Music, Art & Design, Gaming, Food & Coffee, Books & Writing, Outdoors & Travel, Fashion, Tech & Maker, Fitness & Wellness).
- **Transparent Compatibility Matching:**
  - Deterministic compatibility score (0–100%) calculated strictly from user-selected attributes:
    - Shared interests overlap (weighted Jaccard similarity — 65% weight).
    - Shared preferred booth experience modes (20% weight).
    - Recency / active availability preference alignment (15% weight).
  - Displayed with explicit reason chips (e.g., *"82% match · 4 shared interests: Analog Film, Indie Pop, Coffee, Thrift"*).
  - **Zero biometric, facial-analysis, or opaque popularity ranking.**
- **Discovery Feed & Filters:** Filter eligible users by interest tags, preferred booth experience, and online availability; exclude blocked users, self, out-of-cohort users, and users whose privacy visibility excludes discovery.
- **Mutual Connection Workflow:**
  - Send Connection Request with optional short icebreaker note (rate-limited).
  - Incoming & outgoing request queues with **Accept**, **Decline**, or **Withdraw**.
  - Accepted connections appear in **Connections** with **Favorite / Pin** toggle, last-session history, and quick **Invite to Photobooth** action.
- **Safety Controls:** One-tap **Report** and **Block** available on every profile card, connection request, and connection detail drawer.

### Module C — Connection Experience & Session Lifecycle
- **Structured Social Experiences:**
  1. *Classic 4-Strip Duet* (4 synchronized shots, 3s countdown)
  2. *Polaroid Moment* (single hero frame + caption)
  3. *Creative Collage* (3–4 playful shots with mixed framing)
  4. *Solo Studio* (single-user photobooth practice & creation without a partner)
- **End-to-End Session Flow:**
  1. **Select Experience:** Host picks a photobooth experience and invites an accepted connection (or compatible match if recipient's privacy permits).
  2. **Explicit Invitation:** Recipient receives a real-time invitation card showing host profile, shared interests, booth mode, and a clear notice that camera/mic remain OFF until explicitly enabled. Invitations expire automatically after 60 seconds.
  3. **Mutual Acceptance:** Both participants explicitly accept. Declining or expiring returns both cleanly without side effects.
  4. **Pre-Flight Hardware & Consent Check:** Before live media streams open, each user confirms camera device selection, preview check, mic mute/unmute preference, and explicit consent to participate in the live photobooth session. **Cameras and microphones NEVER activate automatically.**
  5. **Active Photobooth Room:** Live WebRTC video connection opens; server tracks presence, heartbeat health, and mutual consent status badges.
  6. **Graceful Exit / Interruption Handling:**
     - **Leave Session** is permanently pinned and immediately stops all local media tracks, closes peer connections, and notifies the server.
     - **Reconnection Window:** Transient network drops enter a 15-second `reconnecting` state with visual indicator and ICE restart before gracefully ending the session.
     - **Session Timeout:** Idle sessions automatically warn at 25 minutes and close cleanly at 30 minutes.
     - **Instant Safety Termination:** Clicking **Report & Block** cuts media immediately (0ms delay), terminates the session server-side, creates a block record, and opens the report submission modal.

### Module D — Digital Photobooth (Primary Feature — Live in Phase 5, v0.6.0)
- **Camera Integration (`CameraDeviceManager` + `LocalMediaController`):**
  - Explicit user-triggered permission request with actionable browser recovery instructions (`NotAllowedError`, `NotFoundError`, `NotReadableError`, `OverconstrainedError`). Cameras and microphones are never activated automatically.
  - Enumerates built-in webcams, external USB webcams, and supported video capture devices; supports device selection without auto-activating when the camera is off.
  - Live device hot-plug detection (`devicechange` event) and unexpected track-end detection (`track.onended`) with clear inline recovery UI.
  - Camera selector dropdown, resolution presets (`480p`, `720p` default, `1080p`), mirror preview toggle, and clean device switching that stops obsolete video tracks without disturbing microphone tracks or dropping the WebRTC session.
- **Dual-Participant & Solo Synchronized Capture (`SyncCaptureCoordinator`):**
  - Reusable capture studio panel embedded directly inside active WebRTC sessions (`/session/:id`) and local Solo Live Booth (`/booth/live`), plus dedicated `/booth` hub and `/booth/setup` hardware pre-flight screen.
  - **Synchronized Clock Calibration & Countdown:** Runs 4-timestamp NTP-style probes (`capture:clock_ping` / `capture:clock_pong`) over the existing `duetbooth-control` `RTCDataChannel` (9-sample rolling window, lowest-60% RTT outlier filter, median offset & uncertainty bound, explicit `250ms` sync deviation reporting). Schedules multi-shot captures using coordinator-epoch timestamps so both peers execute countdowns (`0s` with `450ms` lead time, `3s`, `5s`, `10s`) and capture frames together without premature firing.
  - **Explicit Mutual Capture Readiness Gate:** Strictly separate from session invitation consent, media transport consent, and camera activation. Initiator prepares a sequence; peer accepts or declines; both participants explicitly confirm capture readiness before countdown begins.
  - **Seven Distinct Live Status Dimensions:** Preserves Phase 4's four transport/permission states (**Session Connection**, **Camera Permission**, **Microphone Permission**, **Media Transport**) and adds three distinct Phase 5 states (**Capture Coordination**, **Local Capture State**, **Remote Readiness**).
  - **Shot Review, Retakes & Temporary In-Session Composition:** Displays captured shots in exact order, clearly distinguishing **Local Capture** vs. **Remote Stream Preview** vs. **Final Layout Composition** (`PhotoCompositionService`), supports synchronized individual shot retakes (peer accept/decline + attempt counter + old Object URL revocation), sequence restart, cancellation, and complete temporary in-memory cleanup on leave/termination. Persistent saving, filters, stickers, and sharing remain strictly deferred to Phases 6–7.
- **8 Authoritative Photobooth Layouts (`src/lib/photobooth/layouts.ts`):**
  1. **Classic Vertical Strip** (`classic_vertical_strip`, 2 shots, `6:11`, `720×1320px`)
  2. **Two-Photo Horizontal** (`two_photo_horizontal`, 2 shots, `16:10`, `1440×900px`)
  3. **Three-Photo Vertical Strip** (`three_photo_vertical`, 3 shots, `2:5`, `680×1700px`)
  4. **Four-Photo Grid** (`four_photo_grid`, 4 shots, `15:16`, `1200×1280px`)
  5. **Four-Photo Vertical Strip** (`four_photo_vertical_strip` — default, 4 shots, `1:3`, `640×1920px`)
  6. **Asymmetric Editorial** (`asymmetric_editorial`, 3 shots, `5:4`, `1350×1080px`)
  7. **Two-Column Collage** (`two_column_collage`, 4 shots, `6:7`, `1200×1400px`)
  8. **Studio Multi-Shot Story** (`premium_six_story`, 6 shots, `4:5`, `1200×1500px`)
- **Filter-First Live Photobooth Experience (Refined in v1.3.1):**
  - Streamlined single-screen workflow: **Open booth → Choose layout → Pick filter → Take photo.**
  - **Camera-First Ergonomics:** Live camera viewfinder is the dominant focal point; on both mobile (`390×844`, `360×740`) and desktop (`1440×900`), the camera preview, filter carousel, compact visual layout selector, and prominent `Take Photo` shutter button are all accessible on the first screen without scrolling or clutter.
  - **8 Curated Live Booth Filters (`src/lib/photobooth/booth-filters.ts`):** `Original`, `Natural`, `Warm`, `Vintage`, `Soft`, `Vivid`, `Black & White`, and `Dreamy` — instant live GPU preview on the video feed, optional unobtrusive intensity slider (never required to take a photo), and deterministic pixel baking into captured frames reusing Phase 6's `applyFilterProfileToRgba` pipeline.
  - **Compact Visual Layout Picker:** Miniature layout thumbnails with concise labels (`2 Strip`, `2 Side`, `3 Strip`, `2×2 Grid`, `4 Strip`, `3 Editorial`, `4 Collage`, `6 Story`), horizontal strip + slide-up bottom sheet on mobile and 2×4 grid rail on desktop.
  - **Clean Copy & Retired Virtual Rooms:** User-facing virtual environments, themed rooms, props, draggable decorations, and lighting configuration panels are retired from the photobooth interface (preserving `/booth/virtual` route compatibility and historical capture metadata). Friendly, concise prompts (`"Choose a layout."`, `"Pick a filter."`, `"Waiting for your friend..."`, `"Your photo is ready!"`, `Take Photo`, `Ready`, `Retake`, `Keep Photo`, `Try Again`).

### Module E — Filters & Effects
- **10 Interactive Presets:**
  1. `None (Natural)`
  2. `Vintage` (warm faded shadows, soft sepia lift, subtle grain)
  3. `Black & White` (high-contrast silver-gelatin monochrome)
  4. `Warm Tone` (golden hour amber warmth)
  5. `Cool Tone` (crisp slate/cyan editorial grade)
  6. `Film Aesthetic` (Kodak-inspired lifted blacks, subtle halation & grain)
  7. `Soft Lighting` (gentle glow/bloom highlight roll-off, reduced harsh contrast)
  8. `Retro Camera` (90s disposable camera green-tinted shadows, vignette, date-stamp ready)
  9. `Pastel Aesthetic` (airy lifted exposure, soft desaturated pinks/blues)
  10. `Cartoon-Inspired` (clean quantized tonal posterization + crisp edge accent)
  11. `Decorative Overlays` (toggleable analog light-leak, subtle film dust, soft bokeh sheen)
- **8 Real-Time Adjustment Sliders:**
  - Brightness (`-50` to `+50`)
  - Contrast (`-50` to `+50`)
  - Saturation (`-100` to `+100`)
  - Temperature (`-50` cool to `+50` warm)
  - Exposure (`-2.0` to `+2.0` EV)
  - Vignette (`0` to `100`)
  - Film Grain (`0` to `100`)
  - Soft Blur (`0` to `10px`)
- **Performance Discipline:** Live camera feeds preview via GPU-composited CSS filter chains + overlay canvas layers; final capture and studio adjustments apply deterministic Canvas 2D pixel pipelines for identical preview-to-export fidelity without thermal throttling.

### Module F — Frames, Stickers & Decorations
- **Licensed Character Photo Frames (`v1.3.2`):** Optional transparent-center licensed Sanrio photo frames (`Hello Kitty`, `My Melody`, `Kuromi`, `Cinnamoroll`, `Pompompurin`, `Pochacco`, plus `Original / No Frame`) live in `public/assets/frames/licensed/*.png` and work both during live photobooth capture/strip composition and non-destructively inside Creative Studio's Frames tab.
- **Output & Strip Borders (14 Canvas-Rendered Styles):**
  - Classic & editorial mats (`Clean Studio`, `Paper Matte`, `Darkroom Mount`, `Instant Print`, `35mm Film Strip`, `Editorial Rule`, `Terracotta Blush`, `Sage Archival`).
  - Decorative output frames (`Pastel Gingham`, `Lilac Checker`, `Y2K Chrome`, `Scrapbook Lace`, `Sakura Bloom`, `Starry Night`) with adjustable border thickness and optional bottom print captions.
- **Stickers & Emoji Decorations:** Curated vector SVG sticker library (stars, hearts, sparkles, film icons, tape strips, doodle arrows, speech bubbles) + native emoji picker.
- **Text, Date Stamps & Captions:**
  - Custom text overlays with font family, size, color, pill/tape backing toggle, and alignment.
  - Toggleable analog LED date stamps (`'26 11 26`, `NOV 26, 2026`, or custom).
  - Polaroid/strip bottom caption slot.
- **Interactive Manipulation:** Direct canvas manipulation to drag/reposition, scale via corner handles, rotate via top handle, reorder layers (forward/back), duplicate, or delete any decoration.

### Module G — Photo Editing Studio
- **Dedicated Post-Capture Workspace:** High-resolution interactive canvas centered with collapsible tool panels (Layouts, Filters, Adjust, Frames, Stickers, Text, Crop/Transform).
- **Non-Destructive Editing Recipe:** Preserves raw captured frame images + JSON edit state (`layoutId`, `crop`, `rotation`, `filterPreset`, `adjustments`, `frameId`, `decorations[]`), allowing:
  - Switching layouts after capture without re-taking photos.
  - **Crop** (aspect presets + freeform), **Rotate** (90° steps + fine straighten), and **Scale/Zoom** per frame slot.
  - **Undo / Redo** stack (minimum 30 history snapshots) with keyboard shortcuts (`Ctrl/Cmd+Z`, `Shift+Ctrl/Cmd+Z`).
  - **Reset Editing** back to raw capture state.
  - **Export Preview** showing final pixel dimensions, file format (`PNG`, `JPEG`, `WebP`), estimated file size, and direct download or save-to-gallery action.

### Module H — Photo Gallery & Consent-Based Sharing (Live in Phase 7, v0.8.0)
- **Gallery Organization:**
  - Views: **All Private**, **Saved Sessions**, **Favorites**, **Shared With Me**, and **Consent Requests**, plus custom **Collections/Albums** (`Unsorted`, `Studio Favorites`, `Duet Sessions`, `Night Out`, `Analog Rolls`, or custom user collection names) and keyset cursor `Load More` pagination.
  - Metadata per item: title, caption, capture date, layout type, capture mode (`solo`, `dual`, `upload`, `sample`), dimensions & file size, co-participant attribution (if dual), privacy badge (`Private` / `Shared`), and non-destructive edit recipe availability.
- **Actions:** Authenticated media viewing (no unauthenticated public URLs), authenticated high-res download, re-open in Creative Studio (restoring source images + saved `StudioEditRecipe`), favorite/unfavorite, inline title/caption/collection editing, consent-based share & instant share revocation, recipient "Remove from My Shared View", and permanent confirmed deletion (purging private object storage + Cloud SQL records with durable cleanup fallback).
- **Private-by-Default & Mutual Consent Sharing:**
  - Every saved photo defaults strictly to private owner-only access (`photo_assets` stored exclusively in private object storage via `MediaStorageAdapter`, targeting Supabase Storage private bucket `duet-booth`).
  - **Explicit Save Consent:** Saving from Dual Photobooth, Solo Photobooth, or Creative Studio requires explicit user save consent (idempotency-keyed to prevent duplicate saves on retry).
  - **Explicit Mutual Share Consent:** Sharing a saved photo with an accepted mutual connection requires explicit owner consent AND explicit recipient consent (`pending_consent` → `active`) before the recipient can view or download the media. Dual-capture photos additionally require explicit co-participant consent (`co_participant_share_consent`) before sharing with any third connection.
  - **Instant Revocation & Honest Disclaimer:** Owners or co-participants can revoke any active or pending share immediately; blocking a user, reporting with block, or deleting an account immediately revokes all active shares between those accounts. UI honestly discloses that revocation immediately terminates in-app and signed-URL access but cannot recall files previously downloaded onto another user's device.
  - **Zero Automatic Publishing:** No public feed, no automatic social posting, and no unauthenticated public media URLs.

### Module I — Social Messaging System (Live in Phase 11, v1.1.0)
- **Dedicated Messaging Workspace (`/messages`, `/messages/:conversationId`):**
  - Desktop two-pane workspace (conversation sidebar with search, request badge, and unread indicators + active chat panel with header, timeline, composer, and contextual actions).
  - Responsive mobile single-pane flow (conversation list default → chat view with explicit back navigation, safe-area awareness, and `0px` horizontal overflow).
  - Zero fake conversations or hardcoded users; real empty, loading skeleton, and error states.
- **Private One-to-One Conversations:**
  - Server-authoritative canonical pair deduplication (`user_a_id < user_b_id`), self-conversation prevention, and strict 18+ / active standing / zero-block enforcement on every request.
  - Established mutual connections can start direct conversations immediately (from `/messages`, `/connections`, or another user's `/profile/:username`).
  - Supports cursor pagination for older messages, missed-message sync on reconnect (`?after=`), in-conversation message search, unread tracking, per-conversation notification mute, hide/delete-for-me, and 6 accessible conversation themes (`warm_studio`, `darkroom`, `lavender`, `midnight`, `soft_peach`, `minimal`).
- **Message Requests Policy:**
  - Non-connections cannot drop directly into a recipient's primary inbox; requests follow `privacy_preferences.allow_message_requests` (`connections_only` | `eligible_users` | `nobody`).
  - Supports incoming/outgoing request views, accept (establishes permitted conversation and delivers initial note), decline (without exposing inbox contents or recipient activity), cancel outgoing, 14-day expiration, duplicate prevention, block/restriction enforcement, and rate limiting.
- **Real-Time Messaging, Interactions & Private Photo Sharing:**
  - Extends existing authenticated `/ws` signaling server (no Socket.IO) with persistence-first message delivery, idempotency deduplication, delivery acknowledgments, reciprocal read receipts, and ephemeral privacy-gated typing indicators (`5s` auto-expiry).
  - Supports text (`<= 2000` chars, plain-text XSS-safe rendering), private photo messages (selecting from My Private Gallery or uploading directly through the existing private storage pipeline, requiring co-participant consent for dual-capture photos), and system messages.
  - Message interactions: 7 curated emoji reactions (`❤️ 😂 😮 😢 🔥 👍 👎`) with server-persisted toggle counts, inline message replies, 15-minute sender text edit window with `(edited)` indicator, delete for me vs. delete for everyone, and contextual message reporting (`targetType: 'message'`).
  - Messaging privacy controls in Privacy Center (`/settings/privacy`): Allow Message Requests, Show Read Receipts (reciprocal), Show Typing Indicators, Message Notifications, and Hide Message Previews.

### Module L — Activity & Social Feed (Live in Phase 14, v1.4.0)
- **Personalized Activity Feed (`/feed`):**
  - Reverse-chronological stream with opaque base64url keyset cursor pagination (guaranteeing zero duplicate posts across Load More pagination or manual Refresh), audience filters (`All`, `Connections`, `My Posts`), explicit Refresh action, loading skeletons, and clean empty/error states.
  - Strictly privacy-scoped: renders only posts and lightweight connection activity events the authenticated 18+ viewer is authorized to see.
- **Explicit Photobooth Posts (Zero Automatic Publishing):**
  - Users explicitly choose an eligible owned private gallery strip to publish (either from `/feed` via **Share a Memory** or via **Post to Feed** inside `PhotoDetailModal`), optionally adding a plain-text caption (`<= 500` chars) and selecting audience (`Connections Only` default, `Everyone`, or `Only Me`).
  - Automatically attaches layout metadata and Phase 13 Virtual Studio environment metadata (`studioEnvironmentId`) when captured with a studio scene; media always streams through authenticated `/api/media/:assetId` endpoints (never leaking storage object keys or permanent public URLs).
  - Enforces strict photo ownership, dual-capture co-participant consent (`DUAL_CONSENT_REQUIRED`), and blocks hidden profiles (`profile_visibility = 'hidden'`) from publishing `'everyone'` posts (`HIDDEN_PROFILE_PUBLIC_POST_DISALLOWED`).
- **Likes, Threaded Comments & Moderation:**
  - Server-authoritative like/unlike (`UNIQUE (post_id, user_id)`), batched `viewerHasLiked` flags, plain-text comments (`<= 500` chars, HTML/script rejected), chronological cursor pagination, 15-minute author edit window, owner/post-owner/moderator deletion, and contextual reporting (`feed_post`, `post_comment`) enforced in the Moderation Console (`restrict_post`, `restore_post`, `restrict_comment`, `restore_comment`).
- **Connection Activity & Live Notifications:**
  - Lightweight connection activity events (`post_published`, `album_shared`, `profile_updated`) honoring `privacy_preferences.show_activity_in_feed`.
  - Deduplicated persisted notifications (`feed_notifications` with `UNIQUE (dedup_key)`) honoring `privacy_preferences.activity_notifications_enabled`, excluding self and blocked accounts, pushed live over the existing authenticated `/ws` `SignalingGateway` (`feed:notification`, `feed:unread_updated`) to the navigation badge and in-page Activity Notifications panel.

---

## 4. Core User Journeys

### Journey 1 — New User Onboarding & Profile Setup
1. User lands on **Landing Page**, reads privacy-first promise and visual photobooth preview, clicks **Get Started**.
2. Authenticates on **Registration / Login** screen.
3. Enters **Onboarding**:
   - Step 1: Submits Date of Birth (under-13 blocked politely; cohort assigned server-side).
   - Step 2: Picks `@username`, display name, bio, and optional avatar.
   - Step 3: Selects at least 3 interests and preferred booth styles.
   - Step 4: Confirms default privacy settings (`Private Gallery`, `Camera Off by Default`).
4. Lands on **Home Dashboard** ready to try Solo Booth or explore Discover.

### Journey 2 — Discover → Mutual Connect → Dual Photobooth Session
1. User opens **Discover**, filters by *"Analog Film"* and *"Available Now"*.
2. Sees compatible user cards with transparent match scores and shared interest tags.
3. Sends a Connection Request (with short note) -> recipient accepts on **Connection Requests**.
4. User opens **Connections**, selects the friend, clicks **Invite to Photobooth**, chooses *Classic 4-Strip Duet*.
5. Recipient receives live invitation toast/card -> clicks **Accept**.
6. Both enter **Camera Setup / Pre-Flight Consent**: grant browser camera permission manually, pick webcam + 720p HD, toggle mic mute, check mutual consent box, click **Enter Booth**.
7. Both appear live in **Photobooth** framed in a 4-strip layout; host chooses 3s countdown and triggers **Start Shoot** -> synchronized `3-2-1` flashes capture 4 frames.
8. Both review the 4 frames, approve saving the dual capture, and transition to **Photo Editor**.

### Journey 3 — Customize → Save → Consent-Based Share
1. In **Photo Editor**, user switches from *Four-Frame Photostrip* to *Film Sprocket Strip*, applies `Film Aesthetic`, dials Grain `+25` and Warmth `+15`, adds a date stamp and two SVG stickers, drags/rotates them, undoes one accidental move, and previews export.
2. Clicks **Save to Gallery** -> stored privately with edit recipe; downloads PNG locally.
3. Opens **My Gallery**, clicks **Share with Connection**, selects an approved connection -> if dual photo, sends a consent request to the co-participant before granting view access.

### Journey 4 — Safety Intervention During a Live Session
1. During an active booth session, a participant feels uncomfortable.
2. Clicks pinned **Report & Block** (or **Leave Session**).
3. Client immediately stops local camera/mic tracks (`track.stop()`), closes `RTCPeerConnection`, and sends `session:terminate` + block request to server.
4. Server terminates session for both participants, creates mutual block record, and opens the **Report & Safety Center** modal pre-filled with session context for categorized submission.

---

## 5. Navigation & Screen Inventory

### 5.1 Primary Navigation (9 Destinations)
1. **Home** (`/home`) — Quick booth launch, pending invitations, recent gallery strip, Activity Feed editorial strip, active friends.
2. **Feed** (`/feed`) — Privacy-first Activity & Social Feed with photobooth posts, likes, comments, connection activity, and live unread notifications badge.
3. **Discover** (`/discover`) — Interest-based compatibility feed, filters, match explanations, send request.
4. **Connections** (`/connections`) — Accepted connections, favorites, pending incoming/outgoing requests, session history, direct Message launch.
5. **Messages** (`/messages`) — Real-time 1:1 private conversations, message requests, private photo sharing, reactions, and conversation themes (with live unread + request badge).
6. **Photobooth** (`/booth`) — Simple solo/friend launcher, camera-first filter-first live booth (`/booth/live`, with `/booth/virtual` compatibility redirect), compact visual layouts, 8 live filters, optional cute photo frames (`Original` + 6 themed slots using original placeholder designs pending licensed Sanrio PNGs), and camera setup (`/booth/setup`).
7. **My Gallery** (`/gallery`) — Private photo archive, saved sessions, favorites, shared items, explicit **Post to Feed** handoff, download/delete.
8. **Profile** (`/profile`) — Unified Instagram-style personal profile (`UnifiedProfileView`), customization entry, bio, avatar, interests, connection preferences.
9. **Settings** (`/settings`) — Account settings, privacy center (including Messaging Privacy and Activity & Feed Privacy), camera defaults, blocked users, safety & deletion.

### 5.2 Complete Screen Inventory (19 Core Screens + Moderation Console + Admin Dashboard)

| # | Screen | Route | Auth / Guard | Primary Purpose | Key States |
| --- | --- | --- | --- | --- | --- |
| 1 | **Landing Page** | `/` | Public | Communicate product identity, interactive studio viewfinder preview, safety pillars, sign-in CTA. | Default, signed-in redirect. |
| 2 | **Registration** | `/register` | Public | Account creation entry + policy/terms acceptance. | Idle, loading, error. |
| 3 | **Login** | `/login` | Public | Returning user authentication. | Idle, loading, invalid/error. |
| 4 | **Onboarding** | `/onboarding` | Auth (incomplete) | Age assurance, `@username`, profile, interests, privacy defaults. | Steps 1–4, under-age blocked state, validation errors. |
| 5 | **Home Dashboard** | `/home` | Auth + Onboarded | Daily launchpad: start solo/dual/virtual booth, Activity Feed entry, pending invites, recent captures, suggested matches. | Empty (new user), populated, incoming invite alert. |
| 6 | **Activity Feed** | `/feed` | Auth + Onboarded | Privacy-first social feed of explicitly shared photobooth memories, audience filters, composer modal, likes, comments, connection activity, and Activity Notifications panel. | Empty, loading skeletons, populated with cursor Load More, composer modal, notifications panel. |
| 7 | **Discover** | `/discover` | Auth + Onboarded | Interest-matched discovery cards with transparent compatibility scores & filters. | Populated, filtered empty, loading, rate-limit notice. |
| 8 | **Connection Requests** | `/connections/requests` | Auth + Onboarded | Manage incoming & outgoing mutual connection requests + session invites. | Empty, pending items, accepted/declined feedback. |
| 9 | **Messages** | `/messages`, `/messages/:conversationId` | Auth + Onboarded + Unrestricted | Real-time 1:1 private messaging, message requests, private photo sharing, reactions, replies, edits, deletes, and conversation themes. | Empty, loading skeletons, active chat, request inbox/outbox, offline/reconnect sync, blocked/restricted notices. |
| 10 | **Connection Session** | `/session/:id` | Auth + Participant | Invitation lobby, mutual consent handshake, reconnection status, session controls. | Waiting for invitee, expired, declined, active, reconnecting, ended. |
| 11 | **Camera Setup** | `/booth/setup` | Auth + Onboarded | Explicit camera/mic permission request, device picker, resolution, mirror, hardware test. | Permission prompt, denied recovery guide, device disconnected, ready. |
| 12 | **Photobooth** | `/booth/live/:id?`, `/booth/virtual` | Auth + Consent | Camera-first, filter-first live solo/dual photobooth (`Open Booth → Choose Layout → Pick Filter → Choose Frame (optional) → Take Photo`) with 8 curated live filters, optional licensed Sanrio photo frames, compact visual layout picker, countdown timer, prominent `Take Photo` shutter, and clean review/Studio/Gallery handoff. | Camera off, live preview + filter/frame, counting, capturing, shot review, partner waiting/disconnected. |
| 13 | **Photo Editor** | `/studio/:photoSessionId` | Auth + Owner/Participant | Full creative studio: crop, rotate, filters, 8 sliders, frames, stickers, text, layout switch, undo/redo, export. | Editing, saving, exporting, unsaved-changes guard. |
| 14 | **Photo Gallery** | `/gallery` | Auth + Onboarded | Personal private-by-default gallery, session grouping, favorites, collections, download, consent-sharing, explicit Post to Feed handoff, delete. | Empty, grid view, lightbox detail, share-consent pending. |
| 15 | **Profile** | `/profile`, `/u/:username`, `/profile/:username` | Auth + Onboarded | Unified Instagram-style personal profile (`UnifiedProfileView`): cover banner + decorations, circular avatar, inline stats, bio, earned badges, circular Highlights, optional configured-only Featured Shelf, hairline tabs (`Strips \| Favorites \| About` or `Shared Strips \| About`), 3-column square photo grid, and About-tab widgets. | Customized across 8 themes & 5 layouts, empty sections hidden, own vs visitor actions. |
| 16 | **Profile Customization Studio** | `/settings/profile/customize` | Auth + Onboarded | True live WYSIWYG editor for the Instagram-style profile rendering the exact same `<UnifiedProfileView />` component tree with Desktop/Mobile preview toggle, 8 themes, 5 layouts, custom/preset banners, intro styles, featured strips/albums, About-tab widgets, curated SVG stickers, badges, unsaved-changes guard, and confirmed Reset. | Live preview matching saved profile 1:1, unsaved state, saving, reset confirmation. |
| 17 | **Settings** | `/settings` | Auth + Onboarded | Account management, theme (Studio Light / Darkroom), default camera resolution, notifications, account deletion. | Default, delete-account confirmation modal. |
| 18 | **Privacy Center** | `/settings/privacy` | Auth + Onboarded | Granular visibility controls, online status, invite permissions, Messaging Privacy, Activity & Feed Privacy, blocked users list, data retention & export. | Default, blocked users management, retention settings. |
| 19 | **Report & Safety Center** | `/safety` | Auth + Onboarded | Submit abuse reports (including message, feed post, and comment reports), view safety rules, review submitted report statuses, manage restrictions/blocks. | Report form, report history, safety guidelines. |
| 20 | **Moderation Console** | `/moderation` | Auth + Active Staff (`moderator` or `admin`) | Report-scoped Trust & Safety review queue, audited evidence inspection, content/account enforcement, and security audit log. | Queue list, evidence viewer, action confirmation, audit log. |
| 21 | **Admin Dashboard** | `/admin`, `/admin/users`, `/admin/staff`, `/admin/moderation`, `/admin/analytics`, `/admin/health`, `/admin/audit` | Auth + Active 18+ Onboarded `admin` only | Dedicated platform administration console separate from `/moderation`: Platform Overview KPIs & charts, User Management (search/filter/disable/restore — zero private galleries/messages or impersonation), Staff & Roles (last-admin & self-change protected), Reports & Moderation summary linking to `/moderation`, Privacy-Conscious Activity & Analytics (`7d`/`30d`/`90d`), secret-free System Health diagnostics, and read-only Audit Logs. | Unauth gate, moderator/member `AdminRestrictedGate`, loading/error/empty states, confirmation + reason modals, Warm Studio Light & Darkroom Capture Mode. |

---

## 6. Development Roadmap (Phases 0–15)

| Phase | Scope | Key Exit Criteria |
| --- | --- | --- |
| **Phase 0** | Product, Technical, Database, Security & Privacy Specifications | All 7 docs authored; unresolved decisions approved by stakeholder. |
| **Phase 1** | Foundation: design system, routing, responsive shell, theme (Light/Darkroom), reusable primitives | Clean build, responsive desktop + mobile shell verified in browser. |
| **Phase 2** | Auth, Onboarding (age gate), Profiles, Settings & Privacy Center (with real DB) | Real auth + PostgreSQL persistence, profile CRUD, privacy guards & unit tests passing. |
| **Phase 3** | Social Discovery, Compatibility Engine, Mutual Connection Requests & Favorites | Deterministic match scoring tested; request accept/decline/block flows persisted & verified. |
| **Phase 4** | Real-Time Sessions: WebSocket signaling, presence, invites, mutual consent & WebRTC transport | Real 2-client WebSocket + WebRTC handshake, reconnect handling, and immediate leave/terminate verified. |
| **Phase 5** | Digital Photobooth Engine: `MediaDevices`, device switch, 8 layouts, synchronized countdown & capture | Real camera stream capture, synced countdown protocol, multi-shot composition & retake verified. |
| **Phase 6** | Creative Studio: 10+ filters, 8 sliders, frames, interactive stickers/text, crop/rotate, undo/redo, export | High-res Canvas export matches preview; full transform controls & undo/redo verified. |
| **Phase 7** | Photo Gallery & Consent-Based Sharing: private storage, collections, download, delete, dual-share consent | Strict access control tests; dual-consent save/share workflow verified end-to-end. |
| **Phase 8** | Safety & Moderation: reporting, blocking, rate limiting, spam guards, moderation actions & account deletion | Rate limits active; block terminates live session; account deletion purges owned data. |
| **Phase 9** | Quality Assurance: unit, integration, browser/Playwright E2E, security, camera & interruption testing | All automated suites green; accessibility & responsive audits resolved. |
| **Phase 10** | Production Readiness: deployment config, DB migrations, observability/error handling, runbooks | Production build verified, migration & backup runbooks documented. |
| **Phase 11** | Social Messaging System: 1:1 real-time conversations, message requests, private photo attachments, reactions, replies, edits, deletes, themes & messaging privacy | 26-table schema applied, 17 REST endpoints + `/ws` messaging events verified, 99/99 tests passing, desktop/mobile UI verified. |
| **Phase 12 & Refinement** | Profile Customization 2.0 & Unified Instagram-Style Profile Studio: 8 themes, 5 layouts, private/preset banners, curated SVG stickers, featured strips/albums, About-tab widgets, verifiable badges & single shared `UnifiedProfileView` | 30-table schema + idempotent bootstrap SQL applied; Studio preview matches saved Instagram-style profile 1:1 with zero empty placeholders; 144/144 automated tests passing across 29 suites; desktop & mobile Chromium verified. |
| **Phase 13** | Virtual Photo Studio (`v1.3.0`): 8 curated virtual environments (including 4-palette Seasonal Studio), 7 real-time lighting/atmosphere controls, 12 curated interactive props + plain-text decorative captions, owner-scoped private studio presets, real baked capture/strip composition & Creative Studio handoff, and server-authoritative dual-session `/ws` synchronization | 31-table Cloud SQL schema (`studio_presets` + `sessions.virtual_studio_state`/`virtual_studio_revision`) + idempotent bootstrap SQL applied; 6 REST endpoints + `/ws` sync & revision conflict resolution verified; 153/153 automated tests passing across 31 test files; desktop & mobile Chromium Light/Darkroom verified. |
| **Phase 14** | Activity & Social Feed (`v1.4.0`): privacy-first `/feed` with opaque keyset pagination, explicit photobooth posts (audience, caption, layout & Virtual Studio metadata), authenticated `/api/media/:assetId` delivery, server-authoritative likes & threaded comments (15m edit window), connection activity events, deduplicated `/ws`-pushed notifications, Privacy Center feed switches, Gallery **Post to Feed** handoff, and post/comment reporting & Moderation Console enforcement | 36-table Cloud SQL schema (`feed_posts`, `post_reactions`, `post_comments`, `feed_activity_events`, `feed_notifications` + `privacy_preferences`/`reports`/`moderation_actions` extensions) + idempotent bootstrap SQL applied; 14 REST endpoints + `/ws` notification push verified; 163/163 automated tests passing across all suites; Node 22 native import & desktop/mobile Chromium Light/Darkroom verified. |
| **v1.3.1 Refinement** | Photobooth Simplification & UX Refinement (Filter-First Experience): retired complex user-facing Virtual Studio rooms/props/lighting controls in favor of a camera-first single-screen booth (`Open booth → Choose layout → Pick filter → Take photo`) with 8 curated live filters, compact visual layout picker, friendly short copy, and preserved DB/API/metadata backward compatibility | 168/168 automated tests passing (including 5 new `booth-filters.test.ts` pixel/CSS tests); build & lint clean; Round 1–2 mobile (`390×844`, `360×740`) & desktop (`1440×900`) Chromium Light/Darkroom QA verified first-screen fit & `0px` horizontal overflow. |
| **v1.3.2 Refinement** | Cute Photo Frames (`Sanrio-Themed Frame Collection` + Expanded Studio Borders): 6 licensed transparent-center Sanrio photo frames + 14 Studio output borders, compact `Filters \| Frames` selector, non-destructive Studio framing, and lightweight `edit_recipe` metadata | 176/176 automated tests passing; build & lint clean; Round 1–2 authenticated Chromium QA verified desktop & mobile preview, strip baking, Studio handoff, and `0px` horizontal overflow. |
| **Phase 15** | Admin Dashboard & Platform Management (`v1.5.0`): separate lazy-loaded `/admin` workspace connected to `/moderation` (Platform Overview, User Management, Staff & Roles, Reports & Moderation summary, Privacy-Conscious Activity & Analytics, secret-free System Health, Read-Only Audit Logs), strict server-side `requireAdmin` RBAC, 11 `/api/admin/*` endpoints, transactional last-admin & self-change protection, and immediate disable enforcement across tokens/sessions/WS | Zero DB schema migration required (reuses existing 36-table Cloud SQL schema); 208/208 automated tests passing across 41 test files (including `admin.test.ts` and live Cloud SQL/Express/WS `admin-api.test.ts`); `npm run build` & `tsc --noEmit` clean; `AdminDashboard` verified as a separate lazy chunk; authenticated desktop (`1440×900`) & mobile (`390×844`) Light/Darkroom Chromium verification passed with `0` console errors and `0px` overflow. |

---

## 7. Finalized Phase 0 Decisions (Approved)

1. **Age Policy Scope:** **18+ Only** for initial launch. Strict server-side age assurance blocks underage users from discovery, invitations, and sessions.
2. **Backend Database & Auth Stack:** **Cloud SQL (PostgreSQL) + Drizzle ORM + Firebase Authentication** supporting both **Google Sign-In** and **Email/Password Authentication** with server-side token verification and authorization.
3. **Private Photo Storage Strategy:** **Cloud SQL PostgreSQL for metadata, ownership, sharing permissions, consent records, cleanup jobs, and edit recipes** paired with **Supabase Storage (private bucket `duet-booth`, project ref `hxfccpadsbunynignbwn`)** behind the swappable `MediaStorageAdapter` abstraction (with swappable GCS and dev-only local private adapters; zero image binaries or signed URLs persisted in PostgreSQL).
4. **WebRTC TURN Relay:** **STUN + configurable environment-based TURN** (`TURN_URL`, `TURN_USERNAME`, `TURN_CREDENTIAL` kept strictly server-side; short-lived ICE config served to authenticated session participants) with connection diagnostics and graceful failure handling.
5. **Product Name & Visual Theme:** **DuetBooth** (*"Meet through shared sparks. Capture the moment together."*) with **Warm Studio Light (default)** and **Darkroom Capture Mode** themes.
