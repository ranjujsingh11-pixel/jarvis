# MyLife AI

> **Your Life. Your Intelligence. Your Control.**

MyLife AI is a futuristic personal life-management system and voice-enabled AI assistant built for **Android (Kotlin + Jetpack Compose)** and the **Web / PWA (React + TypeScript + Express + Gemini API)**.

---

## Key Features

- **Futuristic Command Dashboard & Animated AI Orb**: Deep Navy (`#050B18`) and Neon Cyan (`#00D9FF`) HUD with live clock, personalized greeting, Daily Life Score ring, quick actions, and a 5-state interactive AI Orb (`Idle`, `Listening`, `Processing`, `Speaking`, `Error`).
- **Extensible AI Intelligence Engine**: Provider abstraction layer powered by **Gemini** (`gemini-4-hydrogen` / `gemini-3.5-flash-lite`) via a secure server-side proxy (`https://ais-pre-5iit2ndd2xukhsemqeeurp-983879775208.asia-northeast1.run.app`), plus an explicit **Offline Local Mode** when AI credentials or connectivity are unavailable. No API keys are ever embedded in client code or the Android APK.
- **JARVIS-Inspired Personality Studio**: 7 presets (`JARVIS`, `Friendly`, `Professional`, `Teacher`, `Funny`, `Motivational`, `Custom`) with adjustable assistant name, tone, formality, humor, response length, language, and voice preview.
- **Smart Planner & Reminders**: Task CRUD with priorities, dates, times, schedule view, and recurring reminders—creatable manually or via natural language / voice tool calls.
- **Life Trackers & Real Daily Life Score**:
  - **Fitness Tracker**: Daily step goal, workouts, duration, and calories.
  - **Expense Tracker**: Income/expense ledger, monthly cashflow summary, and category budget bars.
  - **Study Tracker**: Study subjects, target hours, live focus stopwatch, and session logs.
  - **Daily Life Score**: Honest weighted habit score across enabled dimensions (starts at zero until real user logs exist).
- **AI Memory & Knowledge Hub (RAG)**: Local long-term memory (`Auto`, `Ask First`, `Manual`) and local document chunking/retrieval for `.txt`, `.md`, `.csv`, `.json`, and `.pdf` files.
- **Hands-Free Single-Clap Activation**: Local on-device `AudioRecord` / Web Audio transient detection that responds to **one sharp clap** with an activation chime and voice capture, plus an Android Foreground Service option (`Always Ready`).
- **Privacy & Ownership**: On-device Room/DataStore (Android) and IndexedDB (Web) storage, full JSON backup export, and one-tap data wipe.

---

## Project Structure

```text
├── android/                        # Native Android app (Kotlin, Jetpack Compose, Room, DataStore)
│   ├── app/src/main/java/com/mylife/ai/
│   │   ├── ai/                     # AIProvider proxy client & local RagRetriever
│   │   ├── data/                   # SettingsDataStore preferences
│   │   ├── database/               # Room entities & MyLifeDao
│   │   ├── models/                 # Domain models, Personality presets, LifeScoreCalculator
│   │   ├── navigation/             # MyLifeNavHost across all 5 tabs & 8 sub-screens
│   │   ├── services/               # WakeForegroundService (microphone foreground service)
│   │   ├── ui/                     # Theme, AiOrbView, LifeScoreRing, & all Compose screens
│   │   ├── viewmodels/             # MyLifeViewModel & tool-calling executor
│   │   ├── voice/                  # SpeechRecognizer & TextToSpeech VoiceEngine
│   │   └── wakeword/               # Local PCM SingleClapDetector
│   └── build.gradle.kts
├── src/                            # Web & PWA frontend (React 19, Vite, Tailwind v4)
├── server.ts                       # Express backend + secure Gemini API proxy (port 3000)
├── .github/workflows/
│   └── android-release.yml         # Automated GitHub Actions APK build & Release publisher
└── SETUP.md                        # Local web development & environment setup guide
```

---

## Android APK Download & Automated GitHub Releases

The workflow at `.github/workflows/android-release.yml` automatically builds `MyLifeAI-android.apk` (`app-debug.apk`) and publishes it to the **Releases** page whenever you push to GitHub or run the workflow manually.

### 1. Push This Repository to GitHub
Download the workspace ZIP, extract it locally, and push to your repository:

```bash
git init
git add .
git commit -m "MyLife AI web PWA + native Android app"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
git push -u origin main
```

### 2. Enable Release Publishing Permissions (If Releases Was Empty)
If the APK did not appear in **Releases** after a push:
1. Open the **Actions** tab in your GitHub repository to check the `Build and Release MyLife AI Android APK` run.
2. Go to **Settings -> Actions -> General -> Workflow permissions** and select **Read and write permissions**, then click **Save**.
3. Re-run the workflow from **Actions -> Build and Release MyLife AI Android APK -> Run workflow**.
4. Once complete, open **Releases** (or download the `MyLifeAI-android-apk` workflow artifact) and install `MyLifeAI-android.apk` on Android 10+.

---

## Running the Web & PWA Backend Locally

See [SETUP.md](./SETUP.md) for environment details.

```bash
npm install
npm run dev
```

Set `GEMINI_API_KEY` in your server environment (never in client code) to enable live Gemini chat, daily insights, and PDF extraction on `http://localhost:3000`.
