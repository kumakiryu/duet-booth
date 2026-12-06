# DuetBooth — Native Mobile Build & Store Release Guide (Android + iOS | Capacitor 7)

This guide covers building, signing, testing, and releasing **DuetBooth** (`app.duetbooth.mobile`) for **Google Play Store (Android)** and **Apple App Store (iOS)** using the existing Capacitor 7 native projects in `android/` and `ios/`.

> **Architecture Preservation Notice**
> DuetBooth mobile apps bundle compiled production frontend assets locally inside the native binary (`webDir: "dist"`). They do **not** wrap the remote Vercel URL inside a generic WebView. All API requests (`HTTPS`) and real-time signaling connections (`WSS`) target the live Render backend (`duetbooth-api`), backed by Cloud SQL PostgreSQL, private Supabase Storage, and Firebase Authentication.

---

## 1. Current Project Baseline

| Setting | Value |
| --- | --- |
| App Name | `DuetBooth` |
| Application ID / Bundle Identifier | `app.duetbooth.mobile` |
| Release Version | `1.5.0` |
| Android `versionCode` / iOS `CURRENT_PROJECT_VERSION` | `2` |
| Capacitor Version | `7.6.11` (`@capacitor/core`, `@capacitor/cli`, `@capacitor/android`, `@capacitor/ios`) |
| Installed Capacitor 7 Plugins | `@capacitor/app`, `@capacitor/browser`, `@capacitor/keyboard`, `@capacitor/share`, `@capacitor/splash-screen`, `@capacitor/status-bar` |
| Android SDK Targets | `minSdk 23`, `compileSdk 36`, `targetSdk 36` |
| Android Gradle Plugin / Gradle Wrapper | AGP `8.9.1` / Gradle `8.11.1` (requires JDK 21) |
| iOS Deployment Target | `iOS 14.0` (`arm64`, Universal iPhone & iPad) |
| Android WebView Origin | `https://localhost` (`androidScheme: "https"`) |
| iOS WKWebView Origin | `capacitor://localhost` (`iosScheme: "capacitor"`) |

---

## 2. Production Backend & Environment Prerequisites

### 2.1 Render API Server (`duetbooth-api`)

Ensure the following environment variables are configured on Render (already defined in `render.yaml`):

```bash
NODE_ENV=production
CORS_ALLOWED_ORIGINS=https://duet-booth.vercel.app,https://localhost,capacitor://localhost
WS_ALLOWED_ORIGINS=https://duet-booth.vercel.app,https://localhost,capacitor://localhost
```

- Never use wildcard `*` in `CORS_ALLOWED_ORIGINS` or `WS_ALLOWED_ORIGINS`.
- Configure **TURN relay credentials** (`TURN_URLS` and `TURN_SHARED_SECRET`) on Render before testing dual sessions over mobile carrier networks (4G/5G CGNAT / symmetric NAT). Without TURN, peer-to-peer WebRTC may connect on shared Wi-Fi but fail across cellular networks.
- Optional iOS store-review flag: `RANDOM_MATCH_IOS_ENABLED="true"` (defaults to `true`; can be set to `"false"` server-side if preparing an iOS-specific release without unscripted stranger matching).

### 2.2 Mobile Frontend Build Environment

**NEVER** place server secrets (`SUPABASE_SERVICE_ROLE_KEY`, `SQL_PASSWORD`, `TURN_SHARED_SECRET`, `RESEND_API_KEY`, private Firebase Admin keys) in `.env.production` or `VITE_*` variables.

When building the bundled production assets for Android/iOS, pass only the public backend URL:

```bash
VITE_API_BASE_URL="https://<your-render-service>.onrender.com" \
VITE_WS_BASE_URL="wss://<your-render-service>.onrender.com/ws" \
npm run mobile:sync
```

Verify that `dist/` contains zero server secrets before syncing or archiving:

```bash
grep -rnE "SUPABASE_SERVICE_ROLE_KEY|TURN_SHARED_SECRET|SQL_PASSWORD|RESEND_API_KEY|BEGIN PRIVATE KEY" dist/
# Expected: no matches (exit code 1)
```

---

## 3. Android Release Build & Play App Signing (`.aab`)

### 3.1 Local Prerequisites

- **JDK 21** (required by Capacitor 7 Android modules)
- **Android Studio** (Meerkat / Narwhal or newer) with **Android SDK Platform 36** and **Build-Tools 36** installed
- Node.js 22+

### 3.2 Generate a Local Upload Keystore (Once — Never Commit to Git)

Run on your local release machine (outside the repository or in a gitignored path):

```bash
keytool -genkeypair -v \
  -storetype PKCS12 \
  -keystore duetbooth-upload-keystore.jks \
  -alias duetbooth-upload \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000
```

Create `android/keystore.properties` (already gitignored — see `android/keystore.properties.example`):

```properties
storeFile=../duetbooth-upload-keystore.jks
storePassword=YOUR_STORE_PASSWORD
keyAlias=duetbooth-upload
keyPassword=YOUR_KEY_PASSWORD
```

*(Alternatively, export `DUETBOOTH_KEYSTORE_FILE`, `DUETBOOTH_KEYSTORE_PASSWORD`, `DUETBOOTH_KEY_ALIAS`, and `DUETBOOTH_KEY_PASSWORD` in your CI secret store.)*

### 3.3 Build the Signed Android App Bundle (`.aab`)

1. Sync production web assets into `android/app/src/main/assets/public`:

   ```bash
   VITE_API_BASE_URL="https://<your-render-service>.onrender.com" npm run mobile:sync
   ```

2. Build the signed release `.aab`:

   ```bash
   cd android
   ./gradlew clean bundleRelease
   ```

3. Output artifact path:

   ```text
   android/app/build/outputs/bundle/release/app-release.aab
   ```

4. Verify signature and manifest before uploading to Google Play Internal Testing:

   ```bash
   jarsigner -verify -verbose -certs android/app/build/outputs/bundle/release/app-release.aab
   ```

### 3.4 Android Release Checklist

- `targetSdkVersion = 36`, `compileSdkVersion = 36` verified in `android/variables.gradle`
- `android:usesCleartextTraffic="false"` and `@xml/network_security_config` verified
- `android:allowBackup="false"` verified
- Adaptive + monochrome launcher icons (`ic_launcher.xml`, `ic_launcher_round.xml`, `ic_launcher_monochrome.xml`) verified
- Minimal permissions only (`INTERNET`, `ACCESS_NETWORK_STATE`, `CAMERA`, `RECORD_AUDIO`, `MODIFY_AUDIO_SETTINGS`) — no unnecessary broad media/storage/location permissions
- Google Play App Signing enabled in Play Console (upload key only in local keystore)

---

## 4. iOS Archive & App Store Connect Upload (`.xcarchive`)

### 4.1 Local Prerequisites

- **macOS** with **Xcode 16+** (required for App Store submissions targeting current iOS SDKs)
- **CocoaPods** (`gem install cocoapods` or `brew install cocoapods`)
- Active **Apple Developer Program** account and App Store Connect record for `app.duetbooth.mobile`

### 4.2 Sync & Install iOS Pods

1. Build and sync production web assets into `ios/App/App/public`:

   ```bash
   VITE_API_BASE_URL="https://<your-render-service>.onrender.com" npm run mobile:sync
   ```

2. Install native CocoaPods dependencies:

   ```bash
   cd ios/App
   pod install --repo-update
   ```

3. Open the **workspace** (never `.xcodeproj` directly):

   ```bash
   open ios/App/App.xcworkspace
   ```

### 4.3 Signing, Capabilities & Archive in Xcode

1. Select the **App** target → **Signing & Capabilities**:
   - Select your **Apple Developer Team**
   - Verify **Bundle Identifier** is `app.duetbooth.mobile`
   - Keep **Automatically manage signing** enabled (or configure App Store Distribution certificate + provisioning profile for CI)
2. Verify **Build Settings / General**:
   - Display Name: `DuetBooth`
   - Version (`MARKETING_VERSION`): `1.5.0`
   - Build (`CURRENT_PROJECT_VERSION`): `2`
   - Deployment Target: `iOS 14.0`
   - Confirm `PrivacyInfo.xcprivacy` is listed in **Build Phases → Copy Bundle Resources**
3. Select **Any iOS Device (arm64)** as the destination and run **Product → Archive**.
4. In Xcode **Organizer**:
   - Click **Validate App** to verify bundle ID, icons, Privacy Manifest, and Info.plist usage strings.
   - Click **Distribute App → App Store Connect → Upload** to send the build to **TestFlight** (do **not** submit for App Store Review until physical-device testing and store metadata are complete).

---

## 5. Authentication & Native OAuth Notes

- **Email & Password + Branded Password Reset:** Fully functional inside native Android and iOS Capacitor builds.
- **Google Sign-In inside Native WebViews:** Google blocks OAuth 2.0 flows inside embedded WebViews (`disallowed_useragent`). DuetBooth therefore hides the web-popup Google Sign-In button inside native Capacitor apps so users never hit a broken OAuth screen.
- **If you want Google Sign-In in native iOS/Android builds later:**
  1. Install a native Firebase Auth plugin (e.g., `@capacitor-firebase/authentication` v7 matching Capacitor 7) and configure gitignored `android/app/google-services.json` and `ios/App/App/GoogleService-Info.plist`.
  2. **Mandatory Apple Guideline 4.8:** If you add Google Sign-In (or any third-party social login) to the iOS app, you **must also implement Sign in with Apple** in the same release. Keeping native auth as Email & Password avoids triggering Guideline 4.8 until both native Google Sign-In and Sign in with Apple are ready together.

---

## 6. Physical Device QA Test Plan (Mandatory Before Store Submission)

Run every check on **at least one physical Android device (Android 13–15)** and **one physical iPhone (iOS 17/18)** across both **Wi-Fi** and **4G/5G cellular** networks:

1. **Cold Launch & Branding:** App icon, monochrome Android icon, darkroom splash screen, status bar contrast in Warm Studio Light & Darkroom Mode, no web "Install App" / PWA banner visible.
2. **Auth & Session Hygiene:** Email/password sign-in, password reset email delivery, kill & relaunch persistence, app background → foreground resume token refresh, logout & account switch verifying zero stale profile/gallery/admin state.
3. **Camera & Microphone Permissions:**
   - First-time deny → clear user-facing error explaining how to re-enable in device Settings.
   - Re-enable in Settings → live camera preview starts cleanly in Solo Booth, Together Booth, and Random Match.
   - Verify camera and mic always start **off** upon entering sessions.
4. **Unified Camera Workspace:**
   - Switch between all 24 effects, filters, 14 layouts, and countdown timers without vertical page scrolling or dropping the camera stream.
   - Front/rear camera toggle, portrait & landscape safe-area clearance, no clipped shutter button.
5. **Dual WebRTC & Carrier TURN Test:**
   - Device A on Wi-Fi + Device B on 5G cellular (TURN relay required): connect Together Booth and Random Match, verify audio/video stability, synchronized 3-2-1 capture, and mutual save approval.
   - Background the app briefly during a session, return to foreground, verify WebSocket signaling reconnects cleanly.
6. **Private Gallery, Studio Editor & Share:**
   - Save strip → verify private signed-URL loading in Gallery → edit in Creative Studio → export/share via native share sheet.
7. **Safety, Block, Report & Account Deletion:**
   - Trigger Block during an active live session → verify immediate camera/mic shutdown, room termination, and visibility severance.
   - Submit confidential report from `/safety`.
   - Delete a disposable test account from **Settings → Delete Account** and confirm immediate sign-out, login removal, and storage object deletion.
8. **Hardware Back Button & Deep Links (Android):**
   - Press Android Back on nested routes (`/gallery`, `/settings/privacy`, `/booth/live`) → navigates backward in SPA without exiting app.
   - Press Back on `/home` → minimizes cleanly.
   - Open `app.duetbooth.mobile://privacy` and `app.duetbooth.mobile://support` → routes directly inside the app.
