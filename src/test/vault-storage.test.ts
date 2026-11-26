import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import {
  emptyVault,
  filterNotes,
  loadVault,
  persistVault,
  quizScore,
  validateAIInput,
  validateNote,
  type Note,
} from "@/lib/vault-storage";
const note: Note = {
  id: "note-test",
  title: "Neural networks",
  content: "Learning from connected nodes",
  category: "Technology",
  tags: ["AI", "research"],
  createdAt: "2026-11-26T09:00:00Z",
  updatedAt: "2026-11-26T09:00:00Z",
};
beforeEach(async () => {
  await persistVault(emptyVault());
});
describe("Local vault", () => {
  it("persists created notes in IndexedDB and reads them after reopening", async () => {
    await persistVault({ ...emptyVault(), notes: [note] });
    expect((await loadVault()).notes).toEqual([note]);
  });
  it("persists edited notes", async () => {
    await persistVault({ ...emptyVault(), notes: [note] });
    const data = await loadVault();
    await persistVault({
      ...data,
      notes: data.notes.map((n) => ({ ...n, title: "Updated knowledge" })),
    });
    expect((await loadVault()).notes[0]?.title).toBe("Updated knowledge");
  });
  it("persists note deletion", async () => {
    await persistVault({ ...emptyVault(), notes: [note] });
    const data = await loadVault();
    await persistVault({ ...data, notes: data.notes.filter((n) => n.id !== note.id) });
    expect((await loadVault()).notes).toHaveLength(0);
  });
  it("searches note content case insensitively", () => {
    expect(filterNotes([note], "CONNECTED")).toEqual([note]);
    expect(filterNotes([note], "missing")).toEqual([]);
  });
  it("searches tags", () => {
    expect(filterNotes([note], "research")).toEqual([note]);
  });
  it("filters categories", () => {
    expect(filterNotes([note], "", "Technology")).toEqual([note]);
    expect(filterNotes([note], "", "Science")).toEqual([]);
  });
  it("requires a title and content for notes", () => {
    expect(validateNote("", "hello")).not.toBe("");
    expect(validateNote("Title", "")).not.toBe("");
    expect(validateNote("Title", "Knowledge")).toBe("");
  });
  it("validates AI input without creating any AI response", () => {
    expect(validateAIInput("")).not.toBe("");
    expect(validateAIInput("Too short")).not.toBe("");
    expect(validateAIInput("A".repeat(20))).toBe("");
    expect(validateAIInput("A".repeat(20001))).not.toBe("");
  });
  it("tracks concrete quiz scores based on correct choices", () => {
    const questions = [
      { id: "q1", question: "2+2?", options: ["3", "4"], correct: 1 },
      { id: "q2", question: "1+1?", options: ["2", "3"], correct: 0 },
    ];
    expect(quizScore([1, 0], questions)).toBe(2);
    expect(quizScore([0, 0], questions)).toBe(1);
    expect(quizScore([0, 1], questions)).toBe(0);
  });
  it("persists learning history and profile preferences", async () => {
    const data = emptyVault();
    data.settings.name = "John";
    data.sessions = [{ id: "s1", kind: "Quiz", score: 1, total: 2, date: "2026-11-26T09:00:00Z" }];
    await persistVault(data);
    const reopened = await loadVault();
    expect(reopened.settings.name).toBe("John");
    expect(reopened.sessions[0]?.score).toBe(1);
  });
});
