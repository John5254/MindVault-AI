import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  InferenceMode,
  type GenerativeModel,
  type ChatSession,
} from "firebase/ai";
import { getFirebaseApp } from "./firebase";
import { newId, type Flashcard, type Quiz } from "./vault-storage";

// All requests route through Firebase AI Logic; no Gemini API key exists in this app.
export const CLOUD_MODEL = "gemini-2.5-flash";
let hybrid: GenerativeModel | undefined;
let cloud: GenerativeModel | undefined;

/** Hybrid model for supported single-turn text tasks. Call from handlers only. */
export function getHybridModel() {
  hybrid ??= getGenerativeModel(getAI(getFirebaseApp(), { backend: new GoogleAIBackend() }), {
    mode: InferenceMode.PREFER_ON_DEVICE,
    inCloudParams: { model: CLOUD_MODEL },
  });
  return hybrid;
}
/** Cloud-only model for unsupported on-device tasks (multi-turn chat, PDFs). */
export function getCloudModel() {
  cloud ??= getGenerativeModel(getAI(getFirebaseApp(), { backend: new GoogleAIBackend() }), {
    mode: InferenceMode.ONLY_IN_CLOUD,
    inCloudParams: { model: CLOUD_MODEL },
  });
  return cloud;
}
export function startCloudChat(): ChatSession {
  return getCloudModel().startChat();
}

/** Whether Chrome's built-in Prompt API exists in this browser (does not imply model is ready). */
export function hasOnDeviceApi() {
  return typeof window !== "undefined" && "LanguageModel" in window;
}

export type AITask = "summarize" | "explain" | "keypoints" | "flashcards" | "quiz";
export function buildPrompt(task: AITask, input: string, level: string) {
  const base = {
    summarize: `Summarize the following notes. Level of detail: ${level}. Use plain prose.`,
    explain: `Explain this concept clearly. Level of detail: ${level}. Use simple language and one example.`,
    keypoints: `Extract the key points from the following text as a bulleted list. Level of detail: ${level}.`,
    flashcards: `Create 5 ${level.toLowerCase()} flashcards from the material. Reply ONLY with a JSON array like [{"front":"question","back":"answer"}]. No other text.`,
    quiz: `Create 4 ${level.toLowerCase()} multiple-choice questions from the material. Reply ONLY with a JSON array like [{"question":"...","options":["a","b","c","d"],"correct":0}] where correct is the 0-based index of the right option. No other text.`,
  }[task];
  return `${base}\n\n---\n${input.trim()}`;
}

function jsonArray(text: string): unknown[] {
  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");
  if (start < 0 || end <= start) throw new Error("The AI reply did not contain a list.");
  const value: unknown = JSON.parse(text.slice(start, end + 1));
  if (!Array.isArray(value)) throw new Error("The AI reply was not a list.");
  return value;
}
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
export function parseFlashcards(text: string): Flashcard[] {
  const cards = jsonArray(text)
    .map((v) => v as Record<string, unknown>)
    .map((v) => ({ id: newId(), front: str(v["front"]), back: str(v["back"]) }))
    .filter((c) => c.front && c.back);
  if (!cards.length) throw new Error("No usable flashcards were generated.");
  return cards;
}
export function parseQuiz(text: string): Quiz[] {
  const qs = jsonArray(text)
    .map((v) => v as Record<string, unknown>)
    .map((v) => ({
      id: newId(),
      question: str(v["question"]),
      options: Array.isArray(v["options"]) ? v["options"].map(str).filter(Boolean) : [],
      correct: Number(v["correct"]),
    }))
    .filter(
      (q) => q.question && q.options.length >= 2 && Number.isInteger(q.correct) && q.correct >= 0 && q.correct < q.options.length,
    );
  if (!qs.length) throw new Error("No usable quiz questions were generated.");
  return qs;
}

export function friendlyAIError(e: unknown) {
  const msg = e instanceof Error ? e.message : String(e);
  if (typeof navigator !== "undefined" && !navigator.onLine)
    return "You're offline and on-device AI isn't available, so this request couldn't run.";
  if (/app check/i.test(msg))
    return "App Check could not verify this request. Check VITE_RECAPTCHA_ENTERPRISE_SITE_KEY, the key's allowed domains, and the Web app registration in Firebase App Check. Keep enforcement enabled.";
  if (/api-not-enabled|firebasevertexai|firebaseml|AI Logic/i.test(msg))
    return "Firebase AI Logic is not enabled for this Firebase project. Enable it in the Firebase console.";
  if (/quota|429/i.test(msg)) return "The AI quota was reached. Please try again later.";
  return `AI request failed: ${msg}`;
}
