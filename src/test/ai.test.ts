import { describe, expect, it } from "vitest";
import { buildPrompt, parseFlashcards, parseQuiz } from "@/lib/ai";
describe("ai parsing", () => {
  it("parses flashcards from a wrapped reply", () => {
    const c = parseFlashcards('Here:\n```json\n[{"front":"Q","back":"A"},{"front":"","back":"x"}]\n```');
    expect(c).toHaveLength(1);
    expect(c[0]?.front).toBe("Q");
  });
  it("drops quiz questions with an invalid answer index", () => {
    const q = parseQuiz('[{"question":"Q","options":["a","b"],"correct":1},{"question":"R","options":["a","b"],"correct":5}]');
    expect(q).toHaveLength(1);
    expect(q[0]?.correct).toBe(1);
  });
  it("rejects replies with no list", () => {
    expect(() => parseQuiz("sorry")).toThrow();
  });
  it("includes the user's material in the prompt", () => {
    expect(buildPrompt("summarize", "  my notes ", "Concise")).toContain("my notes");
  });
});
