import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Layers,
  ListChecks,
  History,
  Plus,
  RotateCcw,
  ArrowRight,
  Check,
  X,
  Trophy,
  Trash2,
  GraduationCap,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useVault } from "@/components/vault-provider";
import { EmptyState, PageHeading } from "@/components/vault-ui";
import { newId, quizScore } from "@/lib/vault-storage";
import { pageMeta } from "@/lib/page-meta";
export const Route = createFileRoute("/learning")({
  head: () =>
    pageMeta(
      "Learning Lab",
      "Practice your personal flashcards and quizzes, track scores, and revisit your learning history with MINDVAULT AI.",
    ),
  component: Learning,
});
function Learning() {
  const { data, update, saving } = useVault();
  const [tab, setTab] = useState("Flashcards");
  const [create, setCreate] = useState(false);
  const [active, setActive] = useState(false);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [result, setResult] = useState<{ score: number; total: number }>();
  const [selected, setSelected] = useState<number>();
  const [checked, setChecked] = useState(false);
  const [deleteId, setDeleteId] = useState<string>();
  const card = data.cards[index];
  const question = data.quizzes[index];
  function reset() {
    setActive(false);
    setIndex(0);
    setFlipped(false);
    setKnown(0);
    setAnswers([]);
    setSelected(undefined);
    setChecked(false);
    setResult(undefined);
  }
  async function finish(score: number, total: number) {
    if (
      await update((d) => ({
        ...d,
        sessions: [
          {
            id: newId(),
            kind: tab === "Flashcards" ? "Flashcards" : "Quiz",
            score,
            total,
            date: new Date().toISOString(),
          },
          ...d.sessions,
        ],
      }))
    ) {
      setResult({ score, total });
      setActive(false);
      toast.success("Session saved");
    }
  }
  const material = tab === "Flashcards" ? data.cards : data.quizzes;
  return (
    <>
      <PageHeading
        title="Learning Lab"
        description="Don’t just collect knowledge. Make it part of you."
        action={
          tab !== "History" && !active ? (
            <Button variant="brand" onClick={() => setCreate(true)}>
              <Plus />
              {tab === "Flashcards" ? "Add flashcard" : "Add question"}
            </Button>
          ) : undefined
        }
      />
      <div className="stat-grid mb-7">
        <div className="panel stat">
          <div className="icon-tile">
            <Layers />
          </div>
          <p className="stat-value">{data.cards.length}</p>
          <p className="stat-label">Your flashcards</p>
        </div>
        <div className="panel stat">
          <div className="icon-tile cyan">
            <ListChecks />
          </div>
          <p className="stat-value">{data.quizzes.length}</p>
          <p className="stat-label">Quiz questions</p>
        </div>
        <div className="panel stat">
          <div className="icon-tile green">
            <GraduationCap />
          </div>
          <p className="stat-value">{data.sessions.length}</p>
          <p className="stat-label">Completed sessions</p>
        </div>
        <div className="panel stat">
          <div className="icon-tile amber">
            <Trophy />
          </div>
          <p className="stat-value">
            {data.sessions.length
              ? Math.round(
                  (data.sessions.reduce((s, x) => s + x.score, 0) /
                    data.sessions.reduce((s, x) => s + x.total, 0)) *
                    100,
                )
              : 0}
            %
          </p>
          <p className="stat-label">Overall accuracy</p>
        </div>
      </div>
      <div className="studio-tools">
        {[
          { name: "Flashcards", icon: Layers },
          { name: "Quiz", icon: ListChecks },
          { name: "History", icon: History },
        ].map((t) => (
          <Button
            key={t.name}
            variant="outline"
            className={tab === t.name ? "tool-active" : ""}
            onClick={() => {
              setTab(t.name);
              reset();
            }}
            disabled={saving}
          >
            <t.icon />
            {t.name}
          </Button>
        ))}
      </div>
      {tab === "History" ? (
        <>
          <h2 className="mb-4 text-sm font-semibold">Revision history</h2>
          {data.sessions.length ? (
            <div className="panel overflow-hidden">
              {data.sessions.map((s) => (
                <div key={s.id} className="flex items-center gap-4 border-b p-5 last:border-0">
                  <div className="icon-tile green">
                    <History />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs font-semibold">{s.kind} revision</p>
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      {new Date(s.date).toLocaleString()}
                    </p>
                  </div>
                  <span className="text-xs text-success">
                    {s.score}/{s.total} · {Math.round((s.score / s.total) * 100)}%
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="panel">
              <EmptyState
                title="Every session is a step forward"
                description="Your completed flashcard and quiz sessions will appear here."
              />
            </div>
          )}
        </>
      ) : result ? (
        <div className="panel empty-state min-h-80">
          <Trophy className="text-warning" size={36} />
          <h2 className="mt-5 text-2xl font-semibold">Session complete</h2>
          <p className="mt-3 text-lg text-violet-soft">
            {result.score} / {result.total} · {Math.round((result.score / result.total) * 100)}%
          </p>
          <div
            className="mt-4 h-1.5 w-full max-w-60 overflow-hidden rounded-full bg-secondary"
            aria-hidden="true"
          >
            <div
              className="h-full bg-primary"
              style={{ width: `${Math.round((result.score / result.total) * 100)}%` }}
            />
          </div>
          <p className="mt-4">
            {result.score === result.total
              ? "Perfect round."
              : result.score / result.total >= 0.7
                ? "Strong result — a quick review will lock it in."
                : "Keep going — another round will help it stick."}{" "}
            {tab === "Flashcards" ? "Cards marked as remembered" : "Correct answers"} · Saved to
            revision history
          </p>
          <Button
            variant="brand"
            onClick={() => {
              reset();
              setActive(true);
            }}
          >
            <RotateCcw />
            Practice again
          </Button>
        </div>
      ) : active ? (
        <div className="mx-auto max-w-3xl">
          <div className="mb-5 flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              {tab === "Flashcards" ? "Card" : "Question"} {index + 1} of {material.length}
            </p>
            <Button variant="ghost" onClick={reset}>
              End session
            </Button>
          </div>
          <progress
            className="mb-5 h-1.5 w-full accent-primary"
            value={index}
            max={material.length}
            aria-label="Session progress"
          />
          {tab === "Flashcards" && card ? (
            <>
              <Button
                variant="ghost"
                className="flashcard h-auto whitespace-normal"
                onClick={() => setFlipped((v) => !v)}
                aria-label={flipped ? "Show question" : "Reveal answer"}
              >
                <span className="mb-6 text-[10px] uppercase text-violet-soft">
                  {flipped ? "Answer" : "Question"}
                </span>
                <h2>{flipped ? card.back : card.front}</h2>
                <span className="mt-7 flex items-center gap-2 text-xs text-muted-foreground">
                  <RotateCcw size={13} />
                  {flipped ? "Show question" : "Reveal answer"}
                </span>
              </Button>
              <div className="mt-5 flex justify-center gap-3">
                <Button
                  variant="outline"
                  disabled={!flipped || saving}
                  onClick={async () => {
                    if (index + 1 === data.cards.length) await finish(known, data.cards.length);
                    else {
                      setIndex((i) => i + 1);
                      setFlipped(false);
                    }
                  }}
                >
                  <X />
                  Still learning
                </Button>
                <Button
                  variant="brand"
                  disabled={!flipped || saving}
                  onClick={async () => {
                    if (index + 1 === data.cards.length) await finish(known + 1, data.cards.length);
                    else {
                      setKnown((k) => k + 1);
                      setIndex((i) => i + 1);
                      setFlipped(false);
                    }
                  }}
                >
                  <Check />
                  Got it
                </Button>
              </div>
            </>
          ) : question ? (
            <section className="panel p-7">
              <h2 className="mb-6 break-words text-xl font-semibold">{question.question}</h2>
              <div className="grid gap-3">
                {question.options.map((o, i) => (
                  <Button
                    key={i}
                    variant="outline"
                    aria-pressed={selected === i}
                    aria-disabled={checked}
                    className={`h-auto min-h-12 justify-start whitespace-normal break-words text-left ${
                      !checked
                        ? selected === i
                          ? "tool-active"
                          : ""
                        : i === question.correct
                          ? "border-success text-success"
                          : selected === i
                            ? "border-destructive text-destructive"
                            : "opacity-60"
                    }`}
                    onClick={() => {
                      if (!checked) setSelected(i);
                    }}
                  >
                    <span className="mr-2 text-violet-soft">{String.fromCharCode(65 + i)}</span>
                    {o}
                  </Button>
                ))}
              </div>
              {checked && (
                <div role="status" className="mt-5 rounded-md border p-4 text-sm leading-6">
                  <p
                    className={`font-semibold ${selected === question.correct ? "text-success" : "text-destructive"}`}
                  >
                    {selected === question.correct
                      ? "Correct"
                      : `Not quite — the answer is ${String.fromCharCode(65 + question.correct)}.`}
                  </p>
                  {question.explanation && (
                    <p className="mt-1 break-words text-muted-foreground">{question.explanation}</p>
                  )}
                </div>
              )}
              <div className="mt-6 flex justify-end">
                <Button
                  disabled={selected === undefined || saving}
                  variant="brand"
                  onClick={async () => {
                    if (selected === undefined) return;
                    if (!checked) {
                      setChecked(true);
                      return;
                    }
                    const next = [...answers, selected];
                    if (index + 1 === data.quizzes.length)
                      await finish(quizScore(next, data.quizzes), data.quizzes.length);
                    else {
                      setAnswers(next);
                      setIndex((i) => i + 1);
                      setSelected(undefined);
                      setChecked(false);
                    }
                  }}
                >
                  {!checked
                    ? "Check answer"
                    : index + 1 === data.quizzes.length
                      ? "Finish quiz"
                      : "Next question"}
                  <ArrowRight />
                </Button>
              </div>
            </section>
          ) : null}
        </div>
      ) : material.length ? (
        <>
          <div className="section-heading">
            <div>
              <h2>{tab === "Flashcards" ? "Your flashcard collection" : "Your quiz collection"}</h2>
              <p className="mt-2 text-xs text-muted-foreground">
                Created by you or in AI Studio · Saved on this device
              </p>
            </div>
            <Button variant="brand" onClick={() => setActive(true)}>
              Start session <ArrowRight />
            </Button>
          </div>
          <div className="page-grid">
            {tab === "Flashcards"
              ? data.cards.map((c) => (
                  <article key={c.id} className="panel p-5">
                    <div className="flex justify-between">
                      <span className="tag">FLASHCARD</span>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Delete flashcard"
                        title="Delete flashcard"
                        onClick={() => setDeleteId(c.id)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                    <h3 className="my-4 break-words text-sm font-semibold">{c.front}</h3>
                    <p className="break-words text-xs leading-6 text-muted-foreground">{c.back}</p>
                  </article>
                ))
              : data.quizzes.map((q) => (
                  <article key={q.id} className="panel p-5">
                    <div className="flex justify-between">
                      <span className="tag">QUIZ QUESTION</span>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Delete question"
                        title="Delete question"
                        onClick={() => setDeleteId(q.id)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                    <h3 className="my-4 break-words text-sm font-semibold">{q.question}</h3>
                    <p className="text-xs text-muted-foreground">
                      {q.options.length} answer choices
                    </p>
                  </article>
                ))}
          </div>
        </>
      ) : (
        <div className="panel">
          <EmptyState
            title={
              tab === "Flashcards"
                ? "Make your first memory stick"
                : "A little challenge goes a long way"
            }
            description={
              tab === "Flashcards"
                ? "Create a flashcard from something you want to remember."
                : "Create your own question and put your knowledge to the test."
            }
            action={
              <Button variant="brand" onClick={() => setCreate(true)}>
                <Plus />
                {tab === "Flashcards" ? "Add flashcard" : "Add question"}
              </Button>
            }
          />
        </div>
      )}
      <Dialog open={create} onOpenChange={setCreate}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {tab === "Flashcards" ? "Create a flashcard" : "Create a quiz question"}
            </DialogTitle>
            <DialogDescription>
              Add your own learning material. Or generate some in AI Studio.
            </DialogDescription>
          </DialogHeader>
          {create && <LearningForm quiz={tab === "Quiz"} onClose={() => setCreate(false)} />}
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!deleteId}
        onOpenChange={(v) => {
          if (!v) setDeleteId(undefined);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete learning material?</DialogTitle>
            <DialogDescription>
              This removes it from your collection. Past session scores will be kept.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDeleteId(undefined)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={saving}
              onClick={async () => {
                if (
                  await update((d) => ({
                    ...d,
                    cards:
                      tab === "Flashcards" ? d.cards.filter((c) => c.id !== deleteId) : d.cards,
                    quizzes:
                      tab === "Quiz" ? d.quizzes.filter((q) => q.id !== deleteId) : d.quizzes,
                  }))
                )
                  setDeleteId(undefined);
              }}
            >
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
function LearningForm({ quiz, onClose }: { quiz: boolean; onClose: () => void }) {
  const { update, saving } = useVault();
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [options, setOptions] = useState(["", "", "", ""]);
  const [correct, setCorrect] = useState(0);
  const [error, setError] = useState("");
  return (
    <form
      className="form-stack mt-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!front.trim() || (!quiz && !back.trim()) || (quiz && options.some((o) => !o.trim()))) {
          setError("Complete all fields before saving.");
          return;
        }
        if (quiz && new Set(options.map((o) => o.trim().toLowerCase())).size !== 4) {
          setError("Each answer choice must be different.");
          return;
        }
        const id = newId();
        if (
          await update((d) =>
            quiz
              ? {
                  ...d,
                  quizzes: [
                    ...d.quizzes,
                    { id, question: front.trim(), options: options.map((o) => o.trim()), correct },
                  ],
                }
              : { ...d, cards: [...d.cards, { id, front: front.trim(), back: back.trim() }] },
          )
        ) {
          toast.success(quiz ? "Question saved" : "Flashcard saved");
          onClose();
        }
      }}
    >
      <label>
        <span className="field-label">{quiz ? "Question" : "Front · Question"}</span>
        <textarea
          className="field min-h-24"
          value={front}
          onChange={(e) => setFront(e.target.value)}
        />
      </label>
      {quiz ? (
        <>
          <fieldset className="space-y-3">
            <legend className="field-label">Answer choices · Select the correct answer</legend>
            {options.map((o, i) => (
              <div key={i} className="flex items-center gap-3">
                <input
                  type="radio"
                  name="correct"
                  aria-label={`Choice ${i + 1} is correct`}
                  checked={correct === i}
                  onChange={() => setCorrect(i)}
                  className="size-4 accent-primary"
                />
                <input
                  aria-label={`Answer choice ${i + 1}`}
                  className="field"
                  value={o}
                  onChange={(e) =>
                    setOptions(options.map((v, j) => (j === i ? e.target.value : v)))
                  }
                />
              </div>
            ))}
          </fieldset>
        </>
      ) : (
        <label>
          <span className="field-label">Back · Answer</span>
          <textarea
            className="field min-h-24"
            value={back}
            onChange={(e) => setBack(e.target.value)}
          />
        </label>
      )}
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
      <div className="flex justify-end">
        <Button type="submit" disabled={saving} variant="brand">
          <Plus />
          {saving ? "Saving…" : quiz ? "Save question" : "Save flashcard"}
        </Button>
      </div>
    </form>
  );
}
