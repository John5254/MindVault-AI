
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

// All requests use Firebase AI Logic.
// No Gemini API key is stored in this application.

export const CLOUD_MODEL = "gemini-3.8-flash";

let hybrid: GenerativeModel | undefined;
let cloud: GenerativeModel | undefined;

/**
 * Hybrid model for supported single-turn text tasks.
 * Uses on-device inference when available and cloud otherwise.
 */
export function getHybridModel(): GenerativeModel {
  hybrid ??= getGenerativeModel(
    getAI(getFirebaseApp(), {
      backend: new GoogleAIBackend(),
    }),
    {
      mode: InferenceMode.PREFER_ON_DEVICE,
      inCloudParams: {
        model: CLOUD_MODEL,
      },
    }
  );

  return hybrid;
}

/**
 * Cloud-only model for tasks that require cloud inference,
 * including PDF processing and multi-turn chat.
 */
export function getCloudModel(): GenerativeModel {
  cloud ??= getGenerativeModel(
    getAI(getFirebaseApp(), {
      backend: new GoogleAIBackend(),
    }),
    {
      mode: InferenceMode.ONLY_IN_CLOUD,
      inCloudParams: {
        model: CLOUD_MODEL,
      },
    }
  );

  return cloud;
}

export function startCloudChat(): ChatSession {
  return getCloudModel().startChat();
}

/**
 * Checks whether Chrome's built-in Prompt API exists.
 * This does not guarantee that an on-device model is ready.
 */
export function hasOnDeviceApi(): boolean {
  return (
    typeof window !== "undefined" &&
    "LanguageModel" in window
  );
}

export type AITask =
  | "summarize"
  | "explain"
  | "keypoints"
  | "flashcards"
  | "quiz";

/**
 * Creates the instruction sent to the AI model.
 */
export function buildPrompt(
  task: AITask,
  input: string,
  level: string
): string {
  const base = {
    summarize: `Summarize the following notes. Level of detail: ${level}. Use plain prose.`,

    explain: `Explain this concept clearly. Level of detail: ${level}. Use simple language and one example.`,

    keypoints: `Extract the key points from the following text as a bulleted list. Level of detail: ${level}.`,

    flashcards: `Create 5 ${level.toLowerCase()} flashcards from the material. Reply ONLY with a JSON array like [{"front":"question","back":"answer"}]. No other text.`,

    quiz: `Create 4 ${level.toLowerCase()} multiple-choice questions from the material. Reply ONLY with a JSON array like [{"question":"...","options":["a","b","c","d"],"correct":0}] where correct is the 0-based index of the right option. No other text.`,
  }[task];

  return `${base}\n\n---\n${input.trim()}`;
}

/**
 * Extracts a JSON array from an AI response.
 */
function jsonArray(text: string): unknown[] {
  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");

  if (start < 0 || end <= start) {
    throw new Error("The AI reply did not contain a list.");
  }

  const value: unknown = JSON.parse(
    text.slice(start, end + 1)
  );

  if (!Array.isArray(value)) {
    throw new Error("The AI reply was not a list.");
  }

  return value;
}

const str = (value: unknown): string =>
  typeof value === "string" ? value.trim() : "";

/**
 * Converts AI output into flashcards.
 */
export function parseFlashcards(text: string): Flashcard[] {
  const cards = jsonArray(text)
    .map((value) => value as Record<string, unknown>)
    .map((value) => ({
      id: newId(),
      front: str(value["front"]),
      back: str(value["back"]),
    }))
    .filter((card) => card.front && card.back);

  if (!cards.length) {
    throw new Error("No usable flashcards were generated.");
  }

  return cards;
}

/**
 * Converts AI output into quiz questions.
 */
export function parseQuiz(text: string): Quiz[] {
  const questions = jsonArray(text)
    .map((value) => value as Record<string, unknown>)
    .map((value) => ({
      id: newId(),
      question: str(value["question"]),
      options: Array.isArray(value["options"])
        ? value["options"].map(str).filter(Boolean)
        : [],
      correct: Number(value["correct"]),
    }))
    .filter(
      (question) =>
        question.question &&
        question.options.length >= 2 &&
        Number.isInteger(question.correct) &&
        question.correct >= 0 &&
        question.correct < question.options.length
    );

  if (!questions.length) {
    throw new Error("No usable quiz questions were generated.");
  }

  return questions;
}

/**
 * Converts technical Firebase AI errors into readable messages.
 */
export function friendlyAIError(e: unknown): string {
  const error =
    e instanceof Error
      ? e
      : new Error(String(e));

  const message = error.message || String(e);

  if (
    typeof navigator !== "undefined" &&
    !navigator.onLine
  ) {
    return "You're offline. Please check your internet connection.";
  }

  if (/app check|attestation/i.test(message)) {
    return "App verification failed. Please refresh and try again.";
  }

  if (
    /503|500|502|504|deadline|timed out|fetch-error|high demand|overloaded|temporarily unavailable/i.test(
      message
    )
  ) {
    return "MINDVAULT AI is temporarily unavailable. The AI service may be busy or taking too long to respond.";
  }

  if (/429|quota/i.test(message)) {
    return "AI usage limit reached. Please try again later.";
  }

  if (
    /api-not-enabled|AI Logic is not enabled/i.test(
      message
    )
  ) {
    return "Firebase AI Logic configuration needs attention.";
  }

  return `MINDVAULT DIAGNOSTIC
Error type: ${error.name}
Error message: ${message}`;
}
