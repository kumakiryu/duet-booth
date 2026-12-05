# duet-booth — Android & iOS Native Build Guide

This project includes ready-to-open **Capacitor** native projects in `android/` and `ios/` (`appId: app.duetbooth.mobile`, `appName: duet-booth`), with camera, microphone, and photo library permissions preconfigured.

## 1. Point the Mobile Build to Your Live Backend

Before syncing the mobile app, set your deployed backend API URL so the bundled Android/iOS app talks to your live server and WebSocket signaling endpoint:

```bash
export VITE_API_BASE_URL="https://your-duetbooth-backend-url"
npm run mobile:sync
```

Also ensure your backend's `CORS_ALLOWED_ORIGINS` and `WS_ALLOWED_ORIGINS` include:
- `https://localhost` (Android WebView origin)
- `capacitor://localhost` (iOS WebView origin)

## 2. Build Android (`.apk` / Google Play `.aab`)

1. Install **Android Studio** (JDK 17+ & Android SDK).
2. Run `npm run mobile:android` (or open the `android/` folder in Android Studio).
3. Wait for Gradle sync to finish, then click **Build → Generate Signed App Bundle / APK** to produce your Play Store `.aab` or sideloadable `.apk`.

## 3. Build iOS (TestFlight / Apple App Store `.ipa`)

1. On a **Mac with Xcode** and CocoaPods installed, install pods:
   ```bash
   cd ios/App && pod install
   ```
2. Run `npm run mobile:ios` (or open `ios/App/App.xcworkspace` in Xcode).
3. Select your Apple Developer Team under **Signing & Capabilities**, then click **Product → Archive** to upload to TestFlight / App Store Connect.
