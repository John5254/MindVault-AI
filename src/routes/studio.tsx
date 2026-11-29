import { useEffect, useState } from "react";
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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeading } from "@/components/vault-ui";
import { useVault } from "@/components/vault-provider";
import { validateAIInput, type Flashcard, type Quiz } from "@/lib/vault-storage";
import {
  buildPrompt,
  friendlyAIError,
  getCloudModel,
  getHybridModel,
  hasOnDeviceApi,
  parseFlashcards,
  parseQuiz,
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
const tools = [
  {
    name: "Summarize",
    icon: AlignLeft,
    subtitle: "The essentials, without the noise.",
    prompt: "Paste the material you’d like to summarize…",
    task: "summarize" as AITask,
  },
  {
    name: "Explain a concept",
    icon: Lightbulb,
    subtitle: "Make the complicated feel simple.",
    prompt: "What would you like to understand? Add context…",
    task: "explain" as AITask,
  },
  {
    name: "Extract key points",
    icon: ListChecks,
    subtitle: "Find the ideas that matter most.",
    prompt: "Paste the text you’d like to break down…",
    task: "keypoints" as AITask,
  },
  {
    name: "Generate flashcards",
    icon: Layers,
    subtitle: "Turn knowledge into lasting memory.",
    prompt: "Paste the material you’d like to learn…",
    task: "flashcards" as AITask,
  },
  {
    name: "Generate quizzes",
    icon: GraduationCap,
    subtitle: "Put your understanding to the test.",
    prompt: "Paste the material for your quiz…",
    task: "quiz" as AITask,
  },
];
function Studio() {
  const search = Route.useSearch();
  const { data, update, saving } = useVault();
  const [toolIndex, setToolIndex] = useState(0);
  const [input, setInput] = useState(search.input ?? "");
  const [source, setSource] = useState("");
  const [error, setError] = useState("");
  const [prepared, setPrepared] = useState(false);
  const [detail, setDetail] = useState("Balanced");
  const [busy, setBusy] = useState("");
  const [progress, setProgress] = useState<number>();
  const [output, setOutput] = useState("");
  const [source2, setSource2] = useState<string>();
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [quiz, setQuiz] = useState<Quiz[]>([]);
  const [online, setOnline] = useState(true);
  const [deviceApi, setDeviceApi] = useState(false);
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
  const reset = () => {
    setPrepared(false);
    setOutput("");
    setSource2(undefined);
    setCards([]);
    setQuiz([]);
  };
  async function run(task: AITask) {
    setBusy("Preparing on-device model…");
    setError("");
    reset();
    try {
      const model = getHybridModel();
      try {
        // Called right after the user's click; reports Chrome's real download progress.
        if (hasOnDeviceApi()) {
          await model.initializeDeviceModel((v) => setProgress(v));
        }
      } catch (e) {
        console.warn("On-device model unavailable, Firebase will fall back to cloud", e);
      }
      setProgress(undefined);
      setBusy("Generating…");
      const result = await model.generateContent(buildPrompt(task, input, detail));
      const text = result.response.text();
      setSource2(result.response.inferenceSource);
      if (task === "flashcards") setCards(parseFlashcards(text));
      else if (task === "quiz") setQuiz(parseQuiz(text));
      else setOutput(text);
      setPrepared(true);
    } catch (e) {
      setError(friendlyAIError(e));
    } finally {
      setProgress(undefined);
      setBusy("");
    }
  }
  async function saveGenerated() {
    const ok = await update((d) => ({
      ...d,
      cards: [...d.cards, ...cards],
      quizzes: [...d.quizzes, ...quiz],
    }));
    if (ok) {
      toast.success("Saved to Learning Lab");
      setCards([]);
      setQuiz([]);
    }
  }
  const tool = tools[toolIndex] ?? tools[0];
  if (!tool) return null;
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
            onClick={() => {
              setToolIndex(i);
              reset();
              setError("");
            }}
          >
            <t.icon />
            {t.name}
          </Button>
        ))}
      </div>
      <div className="grid gap-7 lg:grid-cols-[1.3fr_1fr]">
        <section>
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <tool.icon size={21} className="text-violet-soft" />
            {tool.name}
          </h2>
          <p className="mt-2 text-xs text-muted-foreground">{tool.subtitle}</p>
          <form
            className="form-stack mt-6"
            onSubmit={(e) => {
              e.preventDefault();
              const invalid = validateAIInput(input);
              setError(invalid);
              if (!invalid) void run(tool.task);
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
                  setPrepared(false);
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
                  setPrepared(false);
                  setError("");
                }}
              />
            </label>
            <div className="flex items-center justify-between text-[10px] text-muted-foreground">
              <span>20–20,000 characters</span>
              <span>{input.length.toLocaleString()} characters</span>
            </div>
            <label>
              <span className="field-label">
                {toolIndex >= 3 ? "Difficulty" : "Level of detail"}
              </span>
              <select
                className="field"
                value={detail}
                onChange={(e) => {
                  setDetail(e.target.value);
                  setPrepared(false);
                }}
              >
                {(toolIndex >= 3
                  ? ["Beginner", "Balanced", "Advanced"]
                  : ["Concise", "Balanced", "Detailed"]
                ).map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            {error && (
              <p role="alert" className="text-xs text-destructive">
                {error}
              </p>
            )}
            <div className="flex gap-3">
              <Button variant="brand" type="submit" disabled={!!busy}>
                {busy ? <Loader2 className="animate-spin" /> : <Sparkles />}
                {busy ? "Working…" : "Generate"}
              </Button>
              <Button
                variant="ghost"
                type="button"
                title="Clear input"
                aria-label="Clear input"
                onClick={() => {
                  setInput("");
                  setSource("");
                  setPrepared(false);
                  setError("");
                }}
              >
                <RotateCcw />
              </Button>
            </div>
          </form>
        </section>
        <section className="border-t pt-6 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
          <div className="section-heading">
            <h2>Output</h2>
            <span className="status-pill">
              {busy ? "WORKING" : source2 ? source2.toUpperCase() : "AWAITING INPUT"}
            </span>
          </div>
          {busy ? (
            <div className="panel empty-state min-h-80" role="status">
              <Loader2 className="animate-spin text-violet-soft" />
              <h3>{busy}</h3>
              {progress !== undefined && (
                <div className="w-full max-w-60">
                  <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                    <div className="h-full bg-primary" style={{ width: `${Math.round(progress * 100)}%` }} />
                  </div>
                  <p className="mt-2 text-[11px]">Model download {Math.round(progress * 100)}%</p>
                </div>
              )}
            </div>
          ) : prepared ? (
            <div className="panel min-h-80 p-5 text-sm leading-7">
              <p className="mb-4 flex items-center gap-2 text-[11px] text-muted-foreground">
                {source2 === "on_device" ? <Cpu size={14} className="text-cyan" /> : <Cloud size={14} className="text-violet-soft" />}
                Answered {source2 === "on_device" ? "ON_DEVICE" : source2 === "in_cloud" ? "IN_CLOUD" : "(source not reported)"}
              </p>
              {output && <div className="whitespace-pre-wrap">{output}</div>}
              {cards.map((c) => (
                <div key={c.id} className="mb-3 border-b pb-3 last:border-0">
                  <p className="font-semibold">{c.front}</p>
                  <p className="text-muted-foreground">{c.back}</p>
                </div>
              ))}
              {quiz.map((q) => (
                <div key={q.id} className="mb-3 border-b pb-3 last:border-0">
                  <p className="font-semibold">{q.question}</p>
                  <ol className="ml-5 list-[upper-alpha] text-muted-foreground">
                    {q.options.map((o, i) => (
                      <li key={i} className={i === q.correct ? "text-success" : ""}>{o}</li>
                    ))}
                  </ol>
                </div>
              ))}
              {(cards.length > 0 || quiz.length > 0) && (
                <Button variant="brand" className="mt-3" disabled={saving} onClick={() => void saveGenerated()}>
                  <Save /> Save to Learning Lab
                </Button>
              )}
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
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs">
                <Cpu size={16} className="text-cyan" />
                Local inference
              </span>
              <span className="status-pill">{deviceApi ? "BROWSER SUPPORTS" : "NOT AVAILABLE HERE"}</span>
            </div>
            <div className="flex items-center justify-between">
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

function CloudTools({ online }: { online: boolean }) {
  const { data } = useVault();
  const [chat, setChat] = useState<ChatSession>();
  const [messages, setMessages] = useState<{ role: "you" | "ai"; text: string }[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [pdfAnswer, setPdfAnswer] = useState("");
  const [pdfBusy, setPdfBusy] = useState(false);
  const [err, setErr] = useState("");
  async function send() {
    if (!message.trim()) return;
    const text = message.trim();
    setMessage("");
    setErr("");
    setMessages((m) => [...m, { role: "you", text }]);
    setBusy(true);
    try {
      let session = chat;
      if (!session) {
        session = startCloudChat();
        setChat(session);
        const context = data.notes.slice(0, 20).map((n) => `# ${n.title}\n${n.content}`).join("\n\n").slice(0, 15000);
        if (context) await session.sendMessage(`Use these saved notes as context for my questions. Just reply "OK".\n\n${context}`);
      }
      const r = await session.sendMessage(text);
      setMessages((m) => [...m, { role: "ai", text: r.response.text() }]);
    } catch (e) {
      setErr(friendlyAIError(e));
    } finally {
      setBusy(false);
    }
  }
  async function analyzePdf(file: File) {
    setErr("");
    setPdfAnswer("");
    if (file.type !== "application/pdf") return setErr("Please choose a PDF file.");
    if (file.size > 15 * 1024 * 1024) return setErr("Please choose a PDF under 15 MB.");
    setPdfBusy(true);
    try {
      const b64 = await new Promise<string>((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(String(r.result).split(",")[1] ?? "");
        r.onerror = () => rej(new Error("Could not read the file."));
        r.readAsDataURL(file);
      });
      
const result = await withAIRetry(() =>
  getCloudModel().generateContent([
    "Summarize this PDF and list its key points.",
    {
      type: "inlineData",
      inlineData: {
        mimeType: "application/pdf",
        data: b64,
      },
    },
  ])
);
      
      setPdfAnswer(result.response.text());
    } catch (e) {
      setErr(friendlyAIError(e));
    } finally {
      setPdfBusy(false);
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
        These tasks aren't supported on-device, so they always run in the cloud through Firebase AI Logic.
      </p>
      {!online && (
        <p role="alert" className="mt-3 flex items-center gap-2 text-xs text-warning">
          <WifiOff size={14} /> You're offline. Chat and PDF analysis need a connection.
        </p>
      )}
      {err && <p role="alert" className="mt-3 text-xs text-destructive">{err}</p>}
      <div className="mt-5 grid gap-7 lg:grid-cols-2">
        <div className="panel p-5">
          <div className="max-h-80 space-y-3 overflow-y-auto text-sm">
            {messages.length === 0 && (
              <p className="text-xs text-muted-foreground">Ask anything about your saved notes.</p>
            )}
            {messages.map((m, i) => (
              <p key={i} className={m.role === "you" ? "font-semibold" : "whitespace-pre-wrap text-muted-foreground"}>
                {m.text}
              </p>
            ))}
            {busy && <Loader2 className="animate-spin text-violet-soft" size={16} />}
          </div>
          <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); void send(); }}>
            <input className="field" aria-label="Chat message" placeholder="Ask about your notes…" value={message} onChange={(e) => setMessage(e.target.value)} />
            <Button type="submit" variant="brand" disabled={busy || !online}>Send</Button>
          </form>
        </div>
        <div className="panel p-5">
          <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
            <FileUp size={16} className="text-violet-soft" /> Analyze a PDF
            <input
              type="file"
              accept="application/pdf"
              className="sr-only"
              disabled={pdfBusy || !online}
              onChange={(e) => { const f = e.target.files?.[0]; if (f) void analyzePdf(f); e.target.value = ""; }}
            />
          </label>
          <div className="mt-4 whitespace-pre-wrap text-sm text-muted-foreground">
            {pdfBusy ? <Loader2 className="animate-spin text-violet-soft" size={16} /> : pdfAnswer || "Choose a PDF (up to 15 MB) to get a summary."}
          </div>
        </div>
      </div>
    </section>
  );
}
