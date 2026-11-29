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
export const CLOUD_MODEL = "gemini-3.8-flash";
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


/** Retry temporary Firebase AI failures with exponential backoff. */
export async function withAIRetry<T>(
  operation: () => Promise<T>,
  maxAttempts = 3
): Promise<T> {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : String(error);

      const temporary =
        /503|500|502|504|deadline|timed out|fetch-error|unavailable|high demand/i.test(
          message
        );

      if (!temporary || attempt === maxAttempts) {
        throw error;
      }

      await new Promise((resolve) =>
        setTimeout(resolve, attempt * 2000)
      );
    }
  }

  throw new Error("AI request failed after retries.");
}


export function friendlyAIError(e: unknown) {
  const error = e instanceof Error ? e : new Error(String(e));
  const msg = error.message || String(e);

  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return "You're offline. Please check your internet connection.";
  }

  if (/app check|attestation/i.test(msg)) {
    return "App verification failed. Please refresh and try again.";
  }

  if (/high demand|overloaded|temporarily unavailable/i.test(msg)) {
    return "The AI service is experiencing high demand. Please try again shortly.";
  }

  if (/429|quota/i.test(msg)) {
    return "AI usage limit reached. Please try again later.";
  }

  if (/api-not-enabled|AI Logic is not enabled/i.test(msg)) {
    return "Firebase AI Logic configuration needs attention.";
  }

  return `AI request failed: ${msg}`;
}

if (/503|500|502|504|deadline|timed out|fetch-error/i.test(msg)) {
  return "MINDVAULT AI is taking longer than expected. Please try again shortly.";
}


  return `MINDVAULT DIAGNOSTIC\nError type: ${error.name}\nError code: ${co
