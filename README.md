# MindVault AI: Learn Smarter. Think Deeper. Remember More.

MindVault AI is a private, offline-first study vault for students. Built for learners like Nigerian WAEC and JAMB candidates, who revise on expensive, unreliable mobile data, it turns your notes into summaries, explanations, key points, flashcards and quizzes, using AI that runs **on your own device** whenever it can.

Built for the **Google + Firebase #BuildHybridAI 2026** hackathon.

## How it uses hybrid AI

MindVault uses the **Firebase AI Logic Hybrid Inference SDK** (`firebase/ai`):

- **On-device first:** Studio requests use `InferenceMode.PREFER_ON_DEVICE`, so Gemini Nano runs locally in Chrome. There's no data cost, and your notes never leave your device.
- **Cloud fallback:** if the device can't run the model, or it's still downloading, the request goes automatically to cloud Gemini through Firebase AI Logic.
- **Transparent:** every answer is labelled **ON_DEVICE** or **IN_CLOUD**.

AI Logic is called in `src/lib/ai.ts` and used in `src/routes/studio.tsx`.

## Security

**Firebase App Check** with **reCAPTCHA Enterprise** protects the AI endpoints from abuse (see APP_CHECK.md).

## Features

- **Studio:** Summarize, Explain, Key points, Flashcards and Quiz from any note
- **Vault:** your notes saved locally in IndexedDB (private by default)
- **Learning:** track what you've studied

## Tech stack

React, TypeScript, Vite, TanStack Start, Tailwind, Firebase AI Logic (Gemini Nano + Gemini cloud), Firebase App Check (reCAPTCHA Enterprise), IndexedDB, Vercel.

## Run locally

    git clone https://github.com/John5254/MindVault-AI
    cd MindVault-AI
    npm i
    npm run dev

Environment variables (from Firebase Console → Project settings):
VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN, VITE_FIREBASE_PROJECT_ID, VITE_FIREBASE_STORAGE_BUCKET, VITE_FIREBASE_MESSAGING_SENDER_ID, VITE_FIREBASE_APP_ID, VITE_RECAPTCHA_ENTERPRISE_SITE_KEY

For on-device inference, use a recent desktop Chrome with the built-in Prompt API (Gemini Nano).

## Live demo

https://mindvault-ai-lac.vercel.app

## License

Apache 2.0, see LICENSE.
