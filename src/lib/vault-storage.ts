import { openDB, type DBSchema } from "idb";

export type Note = {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
};
export type Flashcard = { id: string; front: string; back: string };
export type Quiz = {
  id: string;
  question: string;
  options: string[];
  correct: number;
  explanation?: string;
};
export type Session = {
  id: string;
  kind: "Flashcards" | "Quiz";
  score: number;
  total: number;
  date: string;
};
export type Settings = {
  name: string;
  email: string;
  compact: boolean;
  aiPreference: "hybrid" | "local" | "cloud";
  analytics: boolean;
};
export type VaultData = {
  notes: Note[];
  cards: Flashcard[];
  quizzes: Quiz[];
  sessions: Session[];
  settings: Settings;
};
interface VaultDB extends DBSchema {
  state: { key: string; value: VaultData };
}
export const emptyVault = (): VaultData => ({
  notes: [],
  cards: [],
  quizzes: [],
  sessions: [],
  settings: {
    name: "Explorer",
    email: "",
    compact: false,
    aiPreference: "hybrid",
    analytics: false,
  },
});
async function database() {
  return openDB<VaultDB>("mindvault-local", 1, {
    upgrade(db) {
      db.createObjectStore("state");
    },
  });
}
export async function loadVault(): Promise<VaultData> {
  const db = await database();
  try {
    return (await db.get("state", "vault")) ?? emptyVault();
  } finally {
    db.close();
  }
}
export async function persistVault(data: VaultData): Promise<void> {
  const db = await database();
  try {
    await db.put("state", data, "vault");
  } finally {
    db.close();
  }
}
export function filterNotes(notes: Note[], query: string, category = "All categories") {
  const search = query.toLowerCase().trim();
  return notes.filter(
    (n) =>
      (category === "All categories" || n.category === category) &&
      [n.title, n.content, n.category, ...n.tags].join(" ").toLowerCase().includes(search),
  );
}
export function validateNote(title: string, content: string) {
  if (!title.trim()) return "Give your note a title.";
  if (!content.trim()) return "Add some knowledge to your note.";
  return "";
}
export function validateAIInput(input: string) {
  if (!input.trim()) return "Add some text before continuing.";
  if (input.trim().length < 20) return "Please add at least 20 characters of context.";
  if (input.length > 20000) return "Please keep your input under 20,000 characters.";
  return "";
}
export function quizScore(answers: number[], questions: Quiz[]) {
  return questions.reduce(
    (score, question, i) => score + (answers[i] === question.correct ? 1 : 0),
    0,
  );
}
export function newId() {
  return crypto.randomUUID();
}
/** Adds only the items whose key is not already present, ignoring case and spacing. */
export function appendUnique<T>(existing: T[], incoming: T[], key: (item: T) => string) {
  const norm = (item: T) => key(item).toLowerCase().replace(/\s+/g, " ").trim();
  const seen = new Set(existing.map(norm));
  const fresh = incoming.filter((item) => {
    const k = norm(item);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  return { items: [...existing, ...fresh], added: fresh.length };
}
