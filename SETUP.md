# MyLife AI — Setup & Architecture Guide

> **Tagline:** Your Life. Your Intelligence. Your Control.

## Runtime Note (Web Application vs. Native Android APK)
This workspace runs on a **Node.js + Express + React + Vite + TypeScript** stack (port `3000`) rather than an Android Studio / Gradle SDK build environment. Accordingly, MyLife AI is implemented as a responsive full-stack web application featuring mobile-first 5-tab navigation, local IndexedDB persistence, Web Audio API single-clap detection, Web Speech API voice interaction, and a server-side Gemini API proxy. Compiling a native Kotlin `.apk` requires opening an Android Studio project with the Android SDK and Gradle locally.

## Configuring AI API Credentials
1. Never place secret API keys in client-side source code (`src/components/**` or `VITE_*` variables).
2. Configure `GEMINI_API_KEY` on the server environment (or via the **Settings > Secrets** panel in AI Studio):
   ```env
   GEMINI_API_KEY="your-gemini-api-key"
   PORT=3000
   ```
3. Restart the server (`npm run dev`). The `/api/ai/status` endpoint automatically detects the key without exposing it to the browser. If `GEMINI_API_KEY` is absent, the UI explicitly displays an unconfigured status banner rather than simulating fake AI responses.

## Local Development Commands
- `npm install` — Install dependencies.
- `npm run dev` — Start the Express + Vite server on port `3000`.
- `npm run lint` — Type-check with TypeScript (`tsc --noEmit`).
- `npm run build` — Build the production frontend bundle (`dist/`).
- `npm start` — Run the production server (`node server.ts`).
