import { describe, expect, it } from "vitest";
import {
  AIOutputError,
  buildPrompt,
  friendlyAIError,
  parseFlashcards,
  parseQuiz,
  pdfProblem,
  readText,
} from "@/lib/ai";
import { appendUnique } from "@/lib/vault-storage";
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
  it("drops duplicate flashcards", () => {
    const c = parseFlashcards('[{"front":"What is ATP?","back":"a"},{"front":"what is  atp","back":"b"}]');
    expect(c).toHaveLength(1);
  });
  it("drops quiz questions with repeated or empty options and keeps the explanation", () => {
    const q = parseQuiz(
      '[{"question":"A","options":["x","X"],"correct":0},{"question":"B","options":["x",""],"correct":0},{"question":"C","options":["x","y"],"correct":"B","explanation":"because"}]',
    );
    expect(q).toHaveLength(1);
    expect(q[0]?.correct).toBe(1);
    expect(q[0]?.explanation).toBe("because");
  });
  it("turns malformed JSON into a readable message", () => {
    expect(() => parseFlashcards('[{"front":"Q",')).toThrow(AIOutputError);
    expect(() => parseFlashcards('[{"front":"Q" "back"}]')).toThrow(AIOutputError);
  });
  it("rejects empty and blocked replies", () => {
    expect(() => readText({ text: () => "   " })).toThrow(AIOutputError);
    expect(() =>
      readText({
        text: () => {
          throw new Error("blocked");
        },
      }),
    ).toThrow(AIOutputError);
    expect(readText({ text: () => " ok " })).toBe("ok");
  });
  it("adapts the prompt to the chosen level", () => {
    expect(buildPrompt("summarize", "x", "Concise")).not.toBe(buildPrompt("summarize", "x", "Detailed"));
    expect(buildPrompt("explain", "x", "Beginner")).toContain("new to the subject");
  });
  it("shows output problems as written and explains timeouts", () => {
    expect(friendlyAIError(new AIOutputError("No usable flashcards"))).toBe("No usable flashcards");
    expect(friendlyAIError(new Error("Request timed out"))).toContain("too long");
  });
  it("accepts only real PDFs up to 10 MB", () => {
    const ok = { name: "a.pdf", type: "application/pdf", size: 1000 };
    expect(pdfProblem(ok, "%PDF-1.7")).toBe("");
    expect(pdfProblem({ ...ok, type: "image/png" }, "%PDF-1.7")).not.toBe("");
    expect(pdfProblem({ ...ok, size: 0 }, "")).not.toBe("");
    expect(pdfProblem({ ...ok, size: 10 * 1024 * 1024 + 1 }, "%PDF-1.7")).not.toBe("");
    expect(pdfProblem(ok, "<html>")).not.toBe("");
  });
  it("does not save the same learning item twice", () => {
    const r = appendUnique([{ front: "What is ATP?" }], [{ front: "what is  ATP?" }, { front: "New" }], (c) => c.front);
    expect(r.added).toBe(1);
    expect(r.items).toHaveLength(2);
  });
});
