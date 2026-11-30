import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { ChatSession } from "firebase/ai";
import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { zodValidator } from "@tanstack/zod-adapter";
import {
  AlignLeft,
  Lightbulb,
  ListChecks,
  Layers,
  GraduationCap,
  Sparkles,
  ArrowUpRight,
  ShieldCheck,
  Cpu,
  Cloud,
  RotateCcw,
  Loader2,
  WifiOff,
  MessageSquare,
  FileUp,
  Save,
  CheckCircle2,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeading } from "@/components/vault-ui";
import { useVault } from "@/components/vault-provider";
import { AIText } from "@/components/ai-text";
import { useKeptState } from "@/hooks/use-kept-state";
import { appendUnique, validateAIInput, type Flashcard, type Quiz } from "@/lib/vault-storage";
import {
  buildPrompt,
  friendlyAIError,
  getCloudModel,
  getHybridModel,
  hasOnDeviceApi,
  parseFlashcards,
  parseQuiz,
  PDF_PROMPT,
  pdfProblem,
  readText,
  startCloudChat,
  type AITask,
} from "@/lib/ai";
import { pageMeta } from "@/lib/page-meta";
export const Route = createFileRoute("/studio")({
  validateSearch: zodValidator(z.object({ input: z.string().optional() })),
  head: () =>
    pageMeta(
      "AI Studio",
      "Prepare summaries, concept explanations, key points, flashcards, and quizzes in MINDVAULT AI Studio. Runs through Firebase AI Logic hybrid inference.",
    ),
  component: Studio,
});
const detailLevels = ["Concise", "Balanced", "Detailed"];
const difficultyLevels = ["Beginner", "Balanced", "Advanced"];
const tools = [
  {
    name: "Summarize",
    icon: AlignLeft,
    subtitle: "The essentials, without the noise.",
    prompt: "Paste the material you’d like to summarize…",
    task: "summarize" as AITask,
    levelLabel: "Level of detail",
    levels: detailLevels,
  },
  {
    name: "Explain a concept",
    icon: Lightbulb,
    subtitle: "Make the complicated feel simple.",
    prompt: "What would you like to understand? Add context…",
    task: "explain" as AITask,
    levelLabel: "Learner level",
    levels: ["Beginner", "Intermediate", "Advanced"],
  },
  {
    name: "Extract key points",
    icon: ListChecks,
    subtitle: "Find the ideas that matter most.",
    prompt: "Paste the text you’d like to break down…",
    task: "keypoints" as AITask,
    levelLabel: "Level of detail",
    levels: detailLevels,
  },
  {
    name: "Generate flashcards",
    icon: Layers,
    subtitle: "Turn knowledge into lasting memory.",
    prompt: "Paste the material you’d like to learn…",
    task: "flashcards" as AITask,
    levelLabel: "Difficulty",
    levels: difficultyLevels,
  },
  {
    name: "Generate quizzes",
    icon: GraduationCap,
    subtitle: "Put your understanding to the test.",
    prompt: "Paste the material for your quiz…",
    task: "quiz" as AITask,
    levelLabel: "Difficulty",
    levels: difficultyLevels,
  },
];
type StudioResult = {
  text?: string;
  cards?: Flashcard[];
  quiz?: Quiz[];
  source?: string;
  saved?: boolean;
};
function Studio() {
  const search = Route.useSearch();
  const { data, update, saving } = useVault();
  const [toolIndex, setToolIndex] = useKeptState("studio.tool", 0);
  const [input, setInput] = useKeptState("studio.input", search.input ?? "");
  const [source, setSource] = useKeptState("studio.source", "");
  const [detail, setDetail] = useKeptState("studio.detail", "Balanced");
  const [results, setResults] = useKeptState<Partial<Record<AITask, StudioResult>>>(
    "studio.results",
    {},
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [progress, setProgress] = useState<number>();
  const [online, setOnline] = useState(true);
  const [deviceApi, setDeviceApi] = useState(false);
  const running = useRef(false);
  useEffect(() => {
    setDeviceApi(hasOnDeviceApi());
    const sync = () => setOnline(navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);
  useEffect(() => {
    if (search.input !== undefined) {
      setInput(search.input);
      setSource("");
    }
  }, [search.input, setInput, setSource]);
  async function run(task: AITask) {
    if (running.current) return;
    const invalid = validateAIInput(input);
    setError(invalid);
    if (invalid) return;
    if (!navigator.onLine && !hasOnDeviceApi()) {
      setError("You're offline and this browser has no on-device model. Reconnect, then generate.");
      return;
    }
    running.current = true;
    setBusy("Generating…");
    try {
      const model = getHybridModel();
      if (hasOnDeviceApi()) {
        setBusy("Preparing on-device model…");
        try {
          // Called right after the user's click; reports Chrome's real download progress.
          await model.initializeDeviceModel((v) => setProgress(v));
        } catch (e) {
          console.warn("On-device model unavailable, Firebase will fall back to cloud", e);
        }
        setProgress(undefined);
        setBusy("Generating…");
      }
      const result = await model.generateContent(buildPrompt(task, input, detail));
      const text = readText(result.response);
      const from = result.response.inferenceSource;
      const next: StudioResult =
        task === "flashcards"
          ? { cards: parseFlashcards(text) }
          : task === "quiz"
            ? { quiz: parseQuiz(text) }
            : { text };
      setResults((r) => ({ ...r, [task]: from ? { ...next, source: from } : next }));
    } catch (e) {
      setError(friendlyAIError(e));
    } finally {
      running.current = false;
      setProgress(undefined);
      setBusy("");
    }
  }
  const tool = tools[toolIndex] ?? tools[0];
  if (!tool) return null;
  const result = results[tool.task];
  const saveable = (result?.cards?.length ?? 0) + (result?.quiz?.length ?? 0) > 0;
  async function saveGenerated(task: AITask, generated: StudioResult) {
    let added = 0;
    const ok = await update((d) => {
      const cards = appendUnique(d.cards, generated.cards ?? [], (c) => c.front);
      const quizzes = appendUnique(d.quizzes, generated.quiz ?? [], (q) => q.question);
      added = cards.added + quizzes.added;
      return { ...d, cards: cards.items, quizzes: quizzes.items };
    });
    if (ok) {
      toast.success(
        added ? `Saved ${added} to Learning Lab` : "These are already in your Learning Lab",
      );
      setResults((r) => ({ ...r, [task]: { ...generated, saved: true } }));
    }
  }
  return (
    <>
      <PageHeading
        title="AI Studio"
        description="A space to turn what you know into what you understand."
      />
      <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-y py-4">
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <Sparkles size={16} className="text-violet-soft" />
          Firebase AI Logic · Hybrid inference
        </p>
        <span className="status-pill">
          {online ? (
            <>
              <span className="status-dot" />
              {deviceApi ? "ON-DEVICE API DETECTED" : "CLOUD FALLBACK"}
            </>
          ) : (
            <>
              <WifiOff size={12} /> OFFLINE
            </>
          )}
        </span>
      </div>
      <div className="studio-tools mt-7">
        {tools.map((t, i) => (
          <Button
            key={t.name}
            variant="outline"
            className={i === toolIndex ? "tool-active" : ""}
            aria-pressed={i === toolIndex}
            disabled={!!busy}
            onClick={() => {
              setToolIndex(i);
              setDetail(t.levels[1] ?? "Balanced");
              setError("");
            }}
          >
            <t.icon />
            {t.name}
          </Button>
        ))}
      </div>
      <div className="grid gap-7 lg:grid-cols-[1.3fr_1fr]">
        <section className="min-w-0">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <tool.icon size={21} className="text-violet-soft" />
            {tool.name}
          </h2>
          <p className="mt-2 text-xs text-muted-foreground">{tool.subtitle}</p>
          <form
            className="form-stack mt-6"
            onSubmit={(e) => {
              e.preventDefault();
              void run(tool.task);
            }}
          >
            <label>
              <span className="field-label">Use knowledge from your vault</span>
              <select
                className="field"
                value={source}
                onChange={(e) => {
                  const id = e.target.value;
                  setSource(id);
                  setInput(data.notes.find((n) => n.id === id)?.content ?? "");
                  setError("");
                }}
              >
                <option value="">Write or paste your own text</option>
                {data.notes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.title}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="field-label">
                {tool.name === "Explain a concept" ? "Concept and context" : "Source material"}
              </span>
              <textarea
                className="field min-h-64 resize-y"
                placeholder={tool.prompt}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  setError("");
                }}
              />
            </label>
            <div className="flex items-center justify-between text-[10px] text-muted-foreground">
              <span>20–20,000 characters</span>
              <span>{input.length.toLocaleString()} characters</span>
            </div>
            <label>
              <span className="field-label">{tool.levelLabel}</span>
              <select
                className="field"
                value={tool.levels.includes(detail) ? detail : (tool.levels[1] ?? "Balanced")}
                onChange={(e) => setDetail(e.target.value)}
              >
                {tool.levels.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            {error && (
              <p role="alert" className="whitespace-pre-wrap break-words text-xs text-destructive">
                {error}
              </p>
            )}
            <div className="flex gap-3">
              <Button variant="brand" type="submit" disabled={!!busy}>
                {busy ? <Loader2 className="animate-spin" /> : <Sparkles />}
                {busy ? "Working…" : result ? "Generate again" : "Generate"}
              </Button>
              <Button
                variant="ghost"
                type="button"
                title="Clear input"
                aria-label="Clear input"
                disabled={!!busy}
                onClick={() => {
                  setInput("");
                  setSource("");
                  setError("");
                }}
              >
                <RotateCcw />
              </Button>
            </div>
          </form>
        </section>
        <section className="min-w-0 border-t pt-6 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
          <div className="section-heading">
            <h2>Output</h2>
            <span className="status-pill">
              {busy
                ? "WORKING"
                : result
                  ? (result.source?.toUpperCase() ?? "SOURCE NOT REPORTED")
                  : "AWAITING INPUT"}
            </span>
          </div>
          {busy ? (
            <div className="panel empty-state min-h-80" role="status">
              <Loader2 className="animate-spin text-violet-soft" />
              <h3>{busy}</h3>
              {progress !== undefined && (
                <div className="w-full max-w-60">
                  <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                    <div
                      className="h-full bg-primary"
                      style={{ width: `${Math.round(progress * 100)}%` }}
                    />
                  </div>
                  <p className="mt-2 text-[11px]">Model download {Math.round(progress * 100)}%</p>
                </div>
              )}
            </div>
          ) : result ? (
            <div className="panel min-h-80 p-5 text-sm leading-7">
              <p className="mb-4 flex items-center gap-2 border-b pb-3 text-[11px] text-muted-foreground">
                {result.source === "on_device" ? (
                  <Cpu size={14} className="text-cyan" />
                ) : (
                  <Cloud size={14} className="text-violet-soft" />
                )}
                Answered{" "}
                {result.source === "on_device"
                  ? "ON_DEVICE"
                  : result.source === "in_cloud"
                    ? "IN_CLOUD"
                    : "(source not reported)"}
              </p>
              {result.text && <AIText text={result.text} />}
              {result.cards && (
                <ol className="space-y-3">
                  {result.cards.map((c, i) => (
                    <li key={c.id} className="rounded-md border p-4">
                      <p className="text-[10px] uppercase text-violet-soft">Card {i + 1}</p>
                      <p className="mt-1 break-words font-semibold">{c.front}</p>
                      <p className="mt-2 break-words text-muted-foreground">{c.back}</p>
                    </li>
                  ))}
                </ol>
              )}
              {result.quiz && (
                <ol className="space-y-3">
                  {result.quiz.map((q, n) => (
                    <li key={q.id} className="rounded-md border p-4">
                      <p className="text-[10px] uppercase text-violet-soft">Question {n + 1}</p>
                      <p className="mt-1 break-words font-semibold">{q.question}</p>
                      <ol className="ml-5 mt-2 list-[upper-alpha] break-words text-muted-foreground">
                        {q.options.map((o, i) => (
                          <li key={i} className={i === q.correct ? "font-semibold text-success" : ""}>
                            {o}
                            {i === q.correct && <span className="sr-only"> (correct answer)</span>}
                          </li>
                        ))}
                      </ol>
                      {q.explanation && (
                        <p className="mt-2 break-words text-xs text-muted-foreground">
                          Why: {q.explanation}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              )}
              {saveable &&
                (result.saved ? (
                  <p className="mt-4 flex flex-wrap items-center gap-2 text-xs text-success">
                    <CheckCircle2 size={15} /> Saved to Learning Lab
                    <Button asChild variant="link" className="h-auto p-0 text-xs">
                      <Link to="/learning">
                        Open Learning Lab <ArrowUpRight />
                      </Link>
                    </Button>
                  </p>
                ) : (
                  <Button
                    variant="brand"
                    className="mt-4"
                    disabled={saving}
                    onClick={() => void saveGenerated(tool.task, result)}
                  >
                    <Save /> {saving ? "Saving…" : "Save to Learning Lab"}
                  </Button>
                ))}
            </div>
          ) : (
            <div className="panel empty-state min-h-80">
              <div className="icon-tile">
                <Sparkles />
              </div>
              <h3>Room for your next insight</h3>
              <p>
                {online || deviceApi
                  ? "Choose a note or paste text, then generate. Chrome's on-device model is used when available, otherwise Firebase cloud."
                  : "You're offline and this browser has no on-device model, so AI can't run right now."}
              </p>
            </div>
          )}
          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-xs">
                <Cpu size={16} className="text-cyan" />
                Local inference
              </span>
              <span className="status-pill">
                {deviceApi ? "BROWSER SUPPORTS" : "NOT AVAILABLE HERE"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-xs">
                <Cloud size={16} className="text-violet-soft" />
                Cloud inference
              </span>
              <span className="status-pill">{online ? "FIREBASE AI LOGIC" : "OFFLINE"}</span>
            </div>
          </div>
          <p className="mt-6 flex items-start gap-2 border-t pt-5 text-[11px] leading-6 text-muted-foreground">
            <ShieldCheck size={17} className="mt-1 shrink-0 text-success" />
            On-device answers stay in this browser. Cloud answers are sent through Firebase AI
            Logic. The label above always shows where the answer was actually produced.
          </p>
          <Button asChild variant="link" className="mt-2 px-0">
            <Link to="/settings">
              AI preferences <ArrowUpRight />
            </Link>
          </Button>
        </section>
      </div>
      <CloudTools online={online} />
    </>
  );
}

type ChatMessage = { role: "you" | "ai"; text: string };
type PdfResult = { name: string; text: string; source?: string };
function CloudTools({ online }: { online: boolean }) {
  const { data } = useVault();
  const [chat, setChat] = useKeptState<ChatSession | undefined>("studio.chat", undefined);
  const [messages, setMessages] = useKeptState<ChatMessage[]>("studio.messages", []);
  const [message, setMessage] = useKeptState("studio.draft", "");
  const [pdf, setPdf] = useKeptState<PdfResult | undefined>("studio.pdf", undefined);
  const [busy, setBusy] = useState(false);
  const [pdfBusy, setPdfBusy] = useState("");
  const [chatErr, setChatErr] = useState("");
  const [pdfErr, setPdfErr] = useState("");
  const sending = useRef(false);
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = log.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, busy]);
  async function send() {
    const text = message.trim();
    if (!text || sending.current) return;
    if (!navigator.onLine) {
      setChatErr("You're offline. Chat needs a connection.");
      return;
    }
    sending.current = true;
    setMessage("");
    setChatErr("");
    setMessages((m) => [...m, { role: "you", text }]);
    setBusy(true);
    try {
      let session = chat;
      if (!session) {
        // Notes go in as the system instruction, so the first turn is a single request.
        session = startCloudChat(
          data.notes
            .slice(0, 20)
            .map((n) => `# ${n.title}\n${n.content}`)
            .join("\n\n")
            .slice(0, 15000),
        );
        setChat(session);
      }
      const r = await session.sendMessage(text);
      const reply = readText(r.response);
      setMessages((m) => [...m, { role: "ai", text: reply }]);
    } catch (e) {
      // The failed turn is not part of the conversation: put the question back for another try.
      setMessages((m) => {
        const last = m[m.length - 1];
        return last && last.role === "you" && last.text === text ? m.slice(0, -1) : m;
      });
      setMessage(text);
      setChatErr(friendlyAIError(e));
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }
  async function analyzePdf(file: File) {
    if (pdfBusy) return;
    setPdfErr("");
    setPdfBusy("Checking the file…");
    try {
      const head = new TextDecoder("latin1").decode(await file.slice(0, 1024).arrayBuffer());
      const problem = pdfProblem(file, head);
      if (problem) {
        setPdfErr(problem);
        return;
      }
      if (!navigator.onLine) {
        setPdfErr("You're offline. PDF analysis needs a connection.");
        return;
      }
      const b64 = await new Promise<string>((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(String(r.result).split(",")[1] ?? "");
        r.onerror = () => rej(new Error("Could not read the file."));
        r.readAsDataURL(file);
      });
      if (!b64) {
        setPdfErr("This PDF could not be read. Please choose another file.");
        return;
      }
      setPdfBusy(`Reading ${file.name}…`);
      // One request, sent once: the whole document goes to the cloud model.
      const result = await getCloudModel().generateContent([
        PDF_PROMPT,
        {
          type: "inlineData",
          inlineData: {
            mimeType: "application/pdf",
            data: b64,
          },
        },
      ]);
      const text = readText(result.response);
      const from = result.response.inferenceSource;
      setPdf(from ? { name: file.name, text, source: from } : { name: file.name, text });
    } catch (e) {
      setPdfErr(friendlyAIError(e));
    } finally {
      setPdfBusy("");
    }
  }
  return (
    <section className="mt-10 border-t pt-7">
      <div className="section-heading">
        <h2 className="flex items-center gap-2">
          <MessageSquare size={16} className="text-violet-soft" /> Chat & PDF analysis
        </h2>
        <span className="status-pill">CLOUD ONLY</span>
      </div>
      <p className="text-xs text-muted-foreground">
        These tasks aren't supported on-device, so they always run in the cloud through Firebase AI
        Logic.
      </p>
      {!online && (
        <p role="alert" className="mt-3 flex items-center gap-2 text-xs text-warning">
          <WifiOff size={14} /> You're offline. Chat and PDF analysis need a connection.
        </p>
      )}
      <div className="mt-5 grid gap-7 lg:grid-cols-2">
        <div className="panel min-w-0 p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold">Chat with your notes</h3>
            {messages.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={() => {
                  setChat(undefined);
                  setMessages([]);
                  setChatErr("");
                }}
              >
                <Plus /> New chat
              </Button>
            )}
          </div>
          <div
            ref={log}
            role="log"
            aria-label="Conversation"
            className="max-h-96 space-y-3 overflow-y-auto"
          >
            {messages.length === 0 && (
              <p className="text-xs leading-6 text-muted-foreground">
                Ask anything about your saved notes. The conversation remembers earlier questions.
              </p>
            )}
            {messages.map((m, i) =>
              m.role === "you" ? (
                <p
                  key={i}
                  className="ml-auto w-fit max-w-[88%] whitespace-pre-wrap break-words rounded-lg bg-accent px-3 py-2 text-sm"
                >
                  {m.text}
                </p>
              ) : (
                <div
                  key={i}
                  className="max-w-[94%] rounded-lg border px-3 py-2 text-muted-foreground"
                >
                  <AIText text={m.text} />
                </div>
              ),
            )}
            {busy && (
              <p role="status" className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="animate-spin text-violet-soft" size={16} /> Thinking…
              </p>
            )}
          </div>
          {chatErr && (
            <p role="alert" className="mt-3 whitespace-pre-wrap break-words text-xs text-destructive">
              {chatErr}
            </p>
          )}
          <form
            className="mt-4 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <input
              className="field min-w-0"
              aria-label="Chat message"
              placeholder="Ask about your notes…"
              maxLength={4000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            <Button type="submit" variant="brand" disabled={busy || !online || !message.trim()}>
              Send
            </Button>
          </form>
        </div>
        <div className="panel min-w-0 p-5">
          <label
            className={`flex w-fit items-center gap-2 rounded-md border px-3 py-2 text-sm font-semibold focus-within:ring-2 focus-within:ring-ring ${pdfBusy || !online ? "opacity-60" : "cursor-pointer hover:bg-accent"}`}
          >
            <FileUp size={16} className="text-violet-soft" />
            {pdf ? "Analyze another PDF" : "Analyze a PDF"}
            <input
              type="file"
              accept="application/pdf,.pdf"
              className="sr-only"
              disabled={!!pdfBusy || !online}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void analyzePdf(f);
                e.target.value = "";
              }}
            />
          </label>
          {pdfErr && (
            <p role="alert" className="mt-3 whitespace-pre-wrap break-words text-xs text-destructive">
              {pdfErr}
            </p>
          )}
          <div className="mt-4 text-muted-foreground">
            {pdfBusy ? (
              <p role="status" className="flex items-center gap-2 text-xs">
                <Loader2 className="animate-spin text-violet-soft" size={16} /> {pdfBusy}
              </p>
            ) : pdf ? (
              <>
                <p className="mb-3 break-words border-b pb-3 text-[11px]">
                  {pdf.name} · Answered{" "}
                  {pdf.source === "in_cloud"
                    ? "IN_CLOUD"
                    : pdf.source === "on_device"
                      ? "ON_DEVICE"
                      : "(source not reported)"}
                </p>
                <AIText text={pdf.text} />
              </>
            ) : (
              <p className="text-xs leading-6">
                Choose a PDF (up to 10 MB) to get a section-by-section summary and its key points.
                Scanned pages without text may not be readable.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
