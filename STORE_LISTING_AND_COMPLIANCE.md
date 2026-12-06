# DuetBooth — Store Listing Draft & Compliance Readiness Checklist

> **Preparation Only — No Automatic Submission**
> All items below are prepared for developer review. Replace any bracketed operator fields (such as your verified support email or corporate/developer legal name) before uploading to Google Play Console or App Store Connect.

---

## 1. App Metadata Draft (Google Play & Apple App Store)

- **App Name:** `DuetBooth`
- **Subtitle (iOS, max 30 chars):** `Live Dual Photobooth (18+)`
- **Short Description (Google Play, max 80 chars):** `Meet adults through shared interests and capture synced photo strips together.`
- **Primary Category:** Social Networking (iOS) / Social (Google Play)
- **Secondary Category (optional):** Photo & Video / Photography
- **Target Age Rating:** **18+ / Mature 17+ (iOS) & Parental Guidance / 18+ (Google Play IARC)** — strictly adults-only social discovery and live video photobooth.

### Full Description Draft

> DuetBooth is a live digital photobooth and interest-based social space built exclusively for adults (18+).
>
> **Meet & Capture Together**
> - Connect through shared hobbies or join a live session with mutual connections in Together Booth.
> - Step into Solo Booth anytime to shoot clean photo strips, Polaroid prints, and editorial collages.
> - Choose from 24 real-time camera effects, studio color filters, and 14 classic photobooth layouts from one compact camera workspace.
>
> **Consent, Privacy & Safety First**
> - Cameras and microphones always start off until you turn them on.
> - Live video streams are never secretly recorded.
> - Saved strips stay private in your personal gallery, with mutual save approval for dual captures.
> - Instant Leave, Block, and Confidential Reporting tools are built into every profile, session, and conversation.
> - Delete your account and private gallery data permanently anytime inside Settings.

---

## 2. Mandatory Public Compliance URLs (Implemented in App)

Once the Vercel web deployment (`https://duet-booth.vercel.app`) is updated from this repository, these four unauthenticated public routes are ready to paste into both Google Play Console and App Store Connect:

| Store Requirement | Public Route | Production URL |
| --- | --- | --- |
| Privacy Policy URL (Google Play + Apple) | `/privacy` | `https://duet-booth.vercel.app/privacy` |
| External Account Deletion URL (Google Play Mandatory) | `/delete-account` | `https://duet-booth.vercel.app/delete-account` |
| Child Safety Standards / CSAM Policy URL (Google Play Mandatory) | `/child-safety` | `https://duet-booth.vercel.app/child-safety` |
| Support URL (Apple Mandatory) | `/support` | `https://duet-booth.vercel.app/support` |

---

## 3. Store Policy Risk Assessment (Candid Review)

### 3.1 Apple App Store Guideline 1.2 (User-Generated Content & Random Video Matching)

**Risk Level: HIGH — Requires Careful Review Notes & Contingency Plan**

Apple historically scrutinizes live video chat apps offering **unscripted random stranger matching** (Guideline 1.2 / 1.1.4). DuetBooth already implements all four required Guideline 1.2 UGC safeguards:
1. Strict 18+ server-enforced age gate during onboarding.
2. Default-off camera and microphone on session entry (users never see unexpected nudity on instant auto-cam without opt-in controls).
3. One-tap **Report** and **Block** directly inside Random Match, Together Booth, profiles, messages, and `/safety` (blocking immediately kills active rooms, media tracks, and shared photo visibility).
4. Dedicated staff **Moderation Console** (`/moderation`) and **Admin Dashboard** (`/admin`) for timely report review, account restriction/suspension, and content revocation.

**Built-in Server-Side Contingency:** If Apple App Review specifically requests disabling unscripted random stranger matching on iOS while approving Solo Booth, Discover, and Mutual-Connection Together Booth, set `RANDOM_MATCH_IOS_ENABLED=false` on the Render API server (`src/server/app.ts` & `src/server/ws-signaling.ts` enforce this server-side for `capacitor://` iOS clients — never client-only hiding, and never hidden selectively from reviewers).

### 3.2 Apple Guideline 4.8 (Sign in with Apple)

**Status: Mitigated**
- Native Capacitor builds currently authenticate with **Email & Password** only (the web-popup Google button is hidden inside native WebViews).
- Because no third-party social login is offered inside the iOS binary, Guideline 4.8 is not triggered.
- If native Google Sign-In is added later, **Sign in with Apple must be added in the same iOS release**.

### 3.3 Apple Guideline 5.1.1(v) & Google Play Account Deletion Policy

**Status: Implemented & Verified**
- In-app self-service permanent deletion exists at **Settings → Delete Account** (`DELETE /api/me`).
- Deletes Firebase Authentication identity, PostgreSQL account/profile/connections/sessions/posts/gallery metadata, and private Supabase Storage objects.
- Public external web guide exists at `/delete-account`.

### 3.4 Google Play Child Safety Standards Policy (CSAE / CSAM)

**Status: App & Public Policy Prepared — Console Declaration Required**
- Public Child Safety Standards page is live at `/child-safety`.
- Server-enforced 18+ age gate, in-app reporting, instant blocking, moderation console, and audit logs are implemented.
- **Developer Action Required in Play Console:** Complete the **Child Safety Standards** declaration in Google Play Console, paste `https://duet-booth.vercel.app/child-safety`, and provide your real designated Child Safety Point of Contact email address in Play Console.

---

## 4. Data Safety (Google Play) & App Privacy Nutrition Labels (Apple)

Aligned directly with `ios/App/App/PrivacyInfo.xcprivacy` and DuetBooth's real backend behavior:

| Data Type | Collected | Linked to User | Used for Tracking | Purpose |
| --- | --- | --- | --- | --- |
| Email address | Yes | Yes | No | Account management & authentication |
| Name (Display name & @username) | Yes | Yes | No | App functionality (profile & matching) |
| User ID (Firebase UID / internal UUID) | Yes | Yes | No | App functionality & security/moderation |
| Photos & Videos (saved strips, avatars, banners) | Yes | Yes | No | App functionality (private gallery & shared prints) |
| Other User Content (bio, interests, messages, reports) | Yes | Yes | No | App functionality & trust/safety |
| Precise Location / Contacts / Ad IDs / Financial Data | **No** | N/A | **No** | Not collected |

- **Data Encrypted in Transit:** Yes (HTTPS + WSS only; cleartext blocked via Android `network_security_config.xml` and iOS ATS).
- **Users Can Request Data Deletion:** Yes (self-service in-app + `/delete-account`).
- **Third-Party Advertising / Cross-App Tracking:** None (`NSPrivacyTracking = false`, no ATT prompt required).

---

## 5. App Review Test Account Instructions (For Apple & Google Reviewers)

Provide dedicated **adult (18+) non-admin demo credentials** in App Store Connect ("App Review Information") and Google Play Console ("App access") so reviewers can test every authenticated screen without creating a fresh account:

- **Account 1 (Primary Reviewer Account):** Pre-onboarded 18+ member account with completed profile, interests, and 1–2 sample private gallery strips.
- **Account 2 (Optional Partner Account):** Mutually connected 18+ test account so reviewers can verify Together Booth invitation, messaging, blocking, and reporting end-to-end.
- **Never** provide an `admin` or `moderator` account for routine store review unless explicitly requested.
- Include clear review notes explaining:
  1. Camera and microphone start off by default in all photobooth rooms.
  2. Live sessions use mutual opt-in and can be exited or blocked in one tap.
  3. Account deletion can be tested in **Settings → Delete Account** (advise reviewers to test deletion on a disposable account or re-register if needed).

---

## 6. Screenshot & Store Asset Plan

Capture real screenshots on physical devices (or high-DPI simulators for layout shots) showing actual DuetBooth UI:

1. **Unified Camera Workspace (Solo / Together Booth):** Compact camera stage with Effects/Filters/Layout/Timer dock visible in one viewport.
2. **Photostrip & Layout Selector:** Clean 4-frame strip / Polaroid print creation.
3. **Creative Photo Studio Editor:** Non-destructive sticker, frame, caption, and filter editing.
4. **Private Gallery:** Saved photo strips with private-by-default presentation.
5. **Discover & Shared Interests:** Clean interest-based matching cards.
6. **Consent & Safety Controls:** Default-off camera/mic controls, privacy settings, and Report/Block clarity.

**Required Store Graphic Sizes to Prepare Before Submission:**
- **Google Play:** 512×512 PNG app icon, 1024×500 PNG feature graphic, minimum 2 phone screenshots (16:9 or 9:16), optional 7"/10" tablet screenshots.
- **Apple App Store:** 1024×1024 opaque PNG App Icon (already present in `Assets.xcassets/AppIcon.appiconset`), iPhone 6.9" / 6.7" screenshots (1320×2868 or 1290×2796), iPad 13" screenshots if `TARGETED_DEVICE_FAMILY` keeps iPad (`1,2`).
