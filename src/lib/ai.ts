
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

export const CLOUD_MODEL = "gemini-3.5-flash-lite";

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
    },
    { timeout: 90_000 }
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
    },
    { timeout: 150_000 }
  );

  return cloud;
}

/**
 * Starts a multi-turn cloud chat. Saved notes travel as the system
 * instruction, so the first message needs only one request.
 */
export function startCloudChat(notesContext = ""): ChatSession {
  const context = notesContext.trim();
  return getCloudModel().startChat({
    systemInstruction: context
      ? `${CHAT_INSTRUCTION}\n\nThe learner's saved notes:\n\n${context}`
      : `${CHAT_INSTRUCTION}\n\nThe learner has no saved notes yet.`,
  });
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

/** A problem with what the AI returned; its message is safe to show as-is. */
export class AIOutputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AIOutputError";
  }
}

const GROUNDED =
  "Use only the material below. Do not add facts that are not in it; if something is unclear or missing, say so instead of guessing. Keep figures, names, definitions and terminology exactly as written. Never repeat the same point twice.";

const MARKDOWN = "Format the answer with Markdown headings (##) and bullet points (-).";

const CHAT_INSTRUCTION =
  "You are MINDVAULT AI, a patient study tutor. Answer from the learner's saved notes when they are relevant and say clearly when the notes do not cover something. Explain in plain language, define technical terms, and keep answers well organised with short paragraphs or bullet points. Never invent facts.";

export const PDF_PROMPT = `Study this PDF and write a faithful summary. ${MARKDOWN}
Cover every section of the document in its original order — do not skip later sections. Use these parts:
## Overview (2–3 sentences)
## Section by section (one heading per section, with its main facts, definitions and figures)
## Key points (the most important takeaways)
Use only what the document says. If any part is unreadable, scanned without text, or cut off, say so explicitly at the end instead of guessing.`;

export const PDF_MAX_BYTES = 10 * 1024 * 1024;

/**
 * Checks a chosen file before it is sent. `head` is the start of the file's bytes as text.
 * Returns a message to show, or "" when the file looks like a usable PDF.
 */
export function pdfProblem(
  file: { name: string; type: string; size: number },
  head: string
): string {
  const named = file.name.toLowerCase().endsWith(".pdf");
  if (file.type !== "application/pdf" && !(file.type === "" && named)) {
    return "Please choose a PDF file.";
  }
  if (file.size === 0) return "This PDF is empty. Please choose another file.";
  if (file.size > PDF_MAX_BYTES) return "Please choose a PDF under 10 MB.";
  if (!head.includes("%PDF-")) {
    return "This file doesn't look like a valid PDF. It may be damaged — try exporting it again.";
  }
  return "";
}

const pick = (level: string, options: Record<string, string>, fallback: string) =>
  options[level.toLowerCase()] ?? fallback;

/**
 * Creates the instruction sent to the AI model.
 */
export function buildPrompt(
  task: AITask,
  input: string,
  level: string
): string {
  const balancedSummary =
    "Write a balanced summary: a short overview paragraph, then the main ideas under 2–4 short headings with bullet points.";
  const learner = pick(
    level,
    {
      beginner: "someone new to the subject: everyday language and no assumed knowledge",
      advanced: "an advanced learner: precise and technical, including nuances and limits",
    },
    "a learner who already knows the basics"
  );
  const difficulty = pick(
    level,
    {
      beginner: "Beginner difficulty: test core definitions and basic facts.",
      advanced: "Advanced difficulty: test relationships, causes, comparisons and application.",
    },
    "Balanced difficulty: mix recall with understanding."
  );

  const base = {
    summarize: `Summarize the following material. ${pick(
      level,
      {
        concise:
          "Write a concise summary: one overview sentence, then 3–5 bullet points with the most important facts.",
        detailed:
          "Write a detailed summary that covers every part of the material in order under clear headings, keeping all important definitions, figures and relationships between ideas. End with a 'Key takeaways' list.",
      },
      balancedSummary
    )} ${GROUNDED} ${MARKDOWN}`,

    explain: `Explain the concept below for ${learner}. Use the context given to focus the explanation. Be accurate; if you are unsure about something, say so rather than guessing. ${MARKDOWN}
Use these parts:
## In short (1–2 sentences)
## Step by step (numbered stages, simplest first)
## Key terms (each technical term with a plain definition)
## Example (one concrete, accurate example)
## Where it is used (practical applications)`,

    keypoints: `Extract the key points from the following text as a bulleted list. ${pick(
      level,
      {
        concise: "Give the 3–5 most important points.",
        detailed: "Give 10–14 points, or fewer if the text is short.",
      },
      "Give 6–8 points, or fewer if the text is short."
    )} Order them logically, put one idea in each bullet, and put the essential term of each point in **bold**. ${GROUNDED}`,

    flashcards: `Create 5 flashcards from the material. ${difficulty} Each front is one specific question about an important concept; each back is a concise but complete answer of 1–2 sentences. No vague or duplicate cards. ${GROUNDED} Reply ONLY with a JSON array like [{"front":"question","back":"answer"}]. No other text.`,

    quiz: `Create 4 multiple-choice questions from the material. ${difficulty} Each question must be unambiguous and have exactly 4 different options with exactly one correct answer. Do not use "all of the above" or "none of the above". ${GROUNDED} Reply ONLY with a JSON array like [{"question":"...","options":["a","b","c","d"],"correct":0,"explanation":"one sentence on why it is correct"}] where correct is the 0-based index of the right option. No other text.`,
  }[task];

  return `${base}\n\n---\n${input.trim()}`;
}

/**
 * Reads the text of a reply, rejecting blocked or empty answers.
 */
export function readText(response: { text: () => string }): string {
  let text: string;
  try {
    text = response.text().trim();
  } catch {
    throw new AIOutputError(
      "The AI could not answer this request. Try rephrasing it or using different material."
    );
  }
  if (!text) {
    throw new AIOutputError("The AI returned an empty answer. Your input is unchanged — please try again.");
  }
  return text;
}

/**
 * Extracts a JSON array from an AI response.
 */
function jsonArray(text: string): unknown[] {
  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");

  if (start < 0 || end <= start) {
    throw new AIOutputError("The AI reply did not contain a list. Please generate again.");
  }

  let value: unknown;
  try {
    value = JSON.parse(text.slice(start, end + 1));
  } catch {
    throw new AIOutputError("The AI reply could not be read. Please generate again.");
  }

  if (!Array.isArray(value)) {
    throw new AIOutputError("The AI reply was not a list. Please generate again.");
  }

  return value.filter((item) => typeof item === "object" && item !== null);
}

const str = (value: unknown): string =>
  typeof value === "string" ? value.trim() : "";

/** Comparison key that ignores case, spacing and punctuation differences. */
export const sameText = (value: string): string =>
  value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

function unique<T>(items: T[], key: (item: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const k = sameText(key(item));
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/**
 * Converts AI output into flashcards.
 */
export function parseFlashcards(text: string): Flashcard[] {
  const cards = unique(
    jsonArray(text)
      .map((value) => value as Record<string, unknown>)
      .map((value) => ({
        id: newId(),
        front: str(value["front"]),
        back: str(value["back"]),
      }))
      .filter((card) => card.front && card.back),
    (card) => card.front
  );

  if (!cards.length) {
    throw new AIOutputError("No usable flashcards were generated. Please generate again.");
  }

  return cards;
}

function answerIndex(value: unknown): number {
  if (typeof value === "string" && /^[a-z]$/i.test(value.trim())) {
    return value.trim().toLowerCase().charCodeAt(0) - 97;
  }
  return typeof value === "number" || typeof value === "string" ? Number(value) : NaN;
}

/**
 * Converts AI output into quiz questions.
 */
export function parseQuiz(text: string): Quiz[] {
  const questions = unique(
    jsonArray(text)
      .map((value) => value as Record<string, unknown>)
      .map((value): Quiz => {
        const explanation = str(value["explanation"]);
        return {
          id: newId(),
          question: str(value["question"]),
          options: Array.isArray(value["options"]) ? value["options"].map(str) : [],
          correct: answerIndex(value["correct"]),
          ...(explanation ? { explanation } : {}),
        };
      })
      .filter(
        (question) =>
          question.question &&
          question.options.length >= 2 &&
          question.options.every(Boolean) &&
          new Set(question.options.map(sameText)).size === question.options.length &&
          Number.isInteger(question.correct) &&
          question.correct >= 0 &&
          question.correct < question.options.length
      ),
    (question) => question.question
  );

  if (!questions.length) {
    throw new AIOutputError("No usable quiz questions were generated. Please generate again.");
  }

  return questions;
}

/**
 * Converts technical Firebase AI errors into readable messages.
 */

export function friendlyAIError(e: unknown): string {
  if (e instanceof AIOutputError) return e.message;

  const error =
    e instanceof Error ? e : new Error(String(e));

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

  if (/timed out|timeout|deadline|abort/i.test(message)) {
    return "The AI took too long to respond. Your input has been kept — please try again.";
  }

  if (
    /503|500|502|504|fetch-error|failed to fetch|high demand|overloaded|temporarily unavailable/i.test(
      message
    )
  ) {
    return "MINDVAULT AI is temporarily unavailable. The AI service may be busy or unreachable. Your input has been kept.";
  }

  if (/429|quota/i.test(message)) {
    return "AI usage limit reached. Please try again later.";
  }

  if (/api-not-enabled|AI Logic is not enabled/i.test(message)) {
    return "Firebase AI Logic configuration needs attention.";
  }

  if (/blocked|safety|prohibited/i.test(message)) {
    return "The AI could not answer this content. Try rephrasing it or using different material.";
  }

  if (/too large|payload|413/i.test(message)) {
    return "This content is too large to send in one request. Try a shorter text or a smaller file.";
  }

  return `The AI request could not be completed. Your input has been kept.\nDetails: ${message.slice(0, 240)}`;
}
