# MyLife AI — Native Android & GitHub APK Release

This directory contains the native Android Studio Kotlin & Jetpack Compose project for **MyLife AI**:
- **Minimum SDK**: Android 10 (API 29) · **Target SDK**: Android 15 (API 35)
- **UI**: Jetpack Compose + Material 3 (`MyLifeTheme.kt`, `AiOrbView.kt`, `MyLifeNavHost.kt`)
- **Database**: Room (`RoomEntities.kt`) + DataStore
- **Hands-Free Audio**: Local on-device `SingleClapDetector.kt` (`AudioRecord` PCM transient detection) + `WakeForegroundService.kt` (`FOREGROUND_SERVICE_MICROPHONE`)
- **AI Security**: `BackendProxyGeminiProvider.kt` connects to the server-side Gemini proxy (`BuildConfig.AI_PROXY_BASE_URL`) so API keys are never embedded in the APK.

## Automatic GitHub Release APK Build
A GitHub Actions workflow is configured at `/.github/workflows/android-release.yml`. Once you push this project to your GitHub repository:
1. GitHub Actions sets up JDK 17, Android SDK, and Gradle `8.10.2`.
2. It compiles `android/app/build/outputs/apk/debug/app-debug.apk`.
3. It publishes `app-debug.apk` automatically to your repository's **Releases** section.

## Pushing from Your Local Machine
```bash
git init
git add .
git commit -m "MyLife AI web PWA + native Android app"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
git push -u origin main
```
