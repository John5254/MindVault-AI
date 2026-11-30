import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  Sparkles,
  FileText,
  Layers,
  GraduationCap,
  Target,
  Cpu,
  Cloud,
  Zap,
  Activity,
  ShieldCheck,
  Plus,
  Send,
  BookOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useVault } from "@/components/vault-provider";
import {
  PageHeading,
  NewNoteButton,
  EmptyState,
  Unconfigured,
  NoteDetail,
} from "@/components/vault-ui";
import { pageMeta } from "@/lib/page-meta";
import brain from "@/assets/mindvault-brain.asset.json";
export const Route = createFileRoute("/")({
  head: () => ({
    ...pageMeta(
      "Overview",
      "Your personal knowledge dashboard. Capture ideas, revisit notes, and track your learning in MINDVAULT AI.",
    ),
    meta: [
      ...pageMeta(
        "Overview",
        "Your personal knowledge dashboard. Capture ideas, revisit notes, and track your learning in MINDVAULT AI.",
      ).meta,
      { property: "og:image", content: brain.url },
      { name: "twitter:image", content: brain.url },
    ],
  }),
  component: Index,
});
function Index() {
  const { data } = useVault();
  const [selected, setSelected] = useState<string>();
  const [prompt, setPrompt] = useState("");
  const navigate = useNavigate();
  const total = data.sessions.reduce((s, x) => s + x.total, 0);
  const score = data.sessions.reduce((s, x) => s + x.score, 0);
  const progress = total ? Math.round((score / total) * 100) : 0;
  const stats = [
    {
      label: "Saved knowledge",
      value: data.notes.length,
      icon: FileText,
      tone: "",
      sub: "Ideas worth remembering",
    },
    {
      label: "Flashcards",
      value: data.cards.length,
      icon: Layers,
      tone: "cyan",
      sub: "Ready for your next revision",
    },
    {
      label: "Learning sessions",
      value: data.sessions.length,
      icon: GraduationCap,
      tone: "green",
      sub: "Small steps. Lasting knowledge.",
    },
    {
      label: "Learning accuracy",
      value: `${progress}%`,
      icon: Target,
      tone: "amber",
      sub: total ? `${score} of ${total} answers correct` : "Your journey starts here",
    },
  ];
  return (
    <>
      <PageHeading
        title={`Welcome back, ${data.settings.name} 👋`}
        description="A little more curious. A little more knowledgeable. Every day."
        action={<NewNoteButton />}
      />
      <section className="welcome-banner">
        <img
          className="welcome-art"
          src={brain.url}
          alt="A glass brain illuminated by violet and cyan neural connections"
        />
        <div className="welcome-copy">
          <p className="eyebrow">
            <Sparkles size={12} />
            YOUR MIND, CONNECTED
          </p>
          <h2>Big ideas deserve a second brain.</h2>
          <p className="max-w-md text-xs leading-6 text-muted-foreground">
            Capture what inspires you. Connect what you know.
            <br className="hidden sm:block" /> Turn everyday knowledge into your next breakthrough.
          </p>
          <Button asChild variant="brand" className="mt-4 text-[11px]">
            <Link to="/vault">
              Explore your vault <ArrowRight size={13} />
            </Link>
          </Button>
        </div>
      </section>
      <section className="stat-grid" aria-label="Knowledge statistics">
        {stats.map((s) => (
          <article className="panel stat" key={s.label}>
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground">{s.label}</span>
              <div className={`icon-tile ${s.tone}`}>
                <s.icon />
              </div>
            </div>
            <div className="stat-value">{s.value}</div>
            <p className="stat-label">{s.sub}</p>
          </article>
        ))}
      </section>
      <div className="dashboard-columns">
        <div className="min-w-0">
          <section>
            <div className="section-heading">
              <h2>Recently saved knowledge</h2>
              <Button asChild variant="link" className="h-auto p-0 text-[10px]">
                <Link to="/vault">
                  View all <ArrowUpRight size={12} />
                </Link>
              </Button>
            </div>
            <div className="panel">
              {data.notes.length === 0 ? (
                <EmptyState
                  title="A fresh space for your ideas"
                  description="Your first note is the beginning of something great."
                  action={<NewNoteButton />}
                />
              ) : (
                data.notes.slice(0, 3).map((n) => (
                  <Button
                    key={n.id}
                    variant="ghost"
                    className="h-auto w-full justify-start gap-3 rounded-none border-b p-4 last:border-0"
                    onClick={() => setSelected(n.id)}
                  >
                    <div className="icon-tile shrink-0">
                      <FileText />
                    </div>
                    <span className="min-w-0 flex-1 text-left">
                      <span className="block truncate text-xs font-semibold">{n.title}</span>
                      <span className="mt-1 block truncate text-[9px] text-muted-foreground">
                        {n.category} · {new Date(n.updatedAt).toLocaleDateString()}
                      </span>
                    </span>
                    <ArrowUpRight size={14} className="text-muted-foreground" />
                  </Button>
                ))
              )}
            </div>
          </section>
          <section className="mt-6">
            <div className="section-heading">
              <h2 className="flex items-center gap-2">
                <Sparkles size={15} className="text-violet-soft" />
                Ask MINDVAULT
              </h2>
              <span className="status-pill">AI STUDIO</span>
            </div>
            <div className="panel p-5">
              <h3 className="text-[13px] font-semibold">What’s on your mind?</h3>
              <form
                className="mt-4 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  void navigate({ to: "/studio", search: { input: prompt } });
                }}
              >
                <input
                  className="field min-w-0"
                  aria-label="Ask MINDVAULT"
                  placeholder="Ask a question or explore an idea…"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                />
                <Button
                  type="submit"
                  variant="brand"
                  size="icon"
                  className="h-10 w-10 shrink-0"
                  aria-label="Open question in AI Studio"
                >
                  <Send size={15} />
                </Button>
              </form>
              <div className="mt-3 flex flex-wrap gap-2">
                {["Summarize my notes", "Explain a concept", "Create flashcards"].map((t) => (
                  <Button
                    variant="secondary"
                    size="sm"
                    className="text-[9px]"
                    key={t}
                    onClick={() => {
                      void navigate({ to: "/studio", search: { input: t } });
                    }}
                  >
                    {t}
                    <ArrowUpRight size={10} />
                  </Button>
                ))}
              </div>
              <p className="mt-4 flex items-center gap-1.5 text-[9px] text-muted-foreground">
                <ShieldCheck size={11} />
                Questions open in AI Studio, answered on-device or via Firebase.
              </p>
            </div>
          </section>
          <section className="mt-6">
            <div className="section-heading">
              <h2>Recent learning activity</h2>
              <Button asChild variant="link" className="h-auto p-0 text-[10px]">
                <Link to="/learning">
                  Learning Lab <ArrowUpRight size={12} />
                </Link>
              </Button>
            </div>
            <div className="panel">
              {data.sessions.length ? (
                data.sessions.slice(0, 3).map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center gap-3 border-b px-5 py-4 last:border-0"
                  >
                    <div className="icon-tile green">
                      <GraduationCap />
                    </div>
                    <div>
                      <p className="text-xs">{s.kind} session completed</p>
                      <p className="mt-1 text-[9px] text-muted-foreground">
                        {new Date(s.date).toLocaleDateString()}
                      </p>
                    </div>
                    <span className="ml-auto text-xs text-success">
                      {s.score}/{s.total}
                    </span>
                  </div>
                ))
              ) : (
                <div className="flex items-center gap-3 p-5">
                  <div className="icon-tile green">
                    <Activity />
                  </div>
                  <div>
                    <p className="text-xs font-semibold">Your learning story starts here</p>
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      Complete a session to see your progress.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
        <div className="min-w-0">
          <section>
            <div className="section-heading">
              <h2 className="flex items-center gap-2">
                <Zap size={15} className="text-violet-soft" />
                AI engine status
              </h2>
              <span className="text-[9px] text-muted-foreground">HYBRID INFERENCE</span>
            </div>
            <div className="panel p-5">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <span className="size-1.5 rounded-full bg-muted-foreground" />
                Intelligence, on your terms
              </div>
              <p className="mt-2 text-[10px] leading-5 text-muted-foreground">
                On-device privacy. Cloud-scale capability.
              </p>
              <div className="mt-5 border-t pt-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Cpu size={17} className="text-cyan" />
                    <span className="text-xs font-semibold">Local AI</span>
                  </div>
                  <Unconfigured label="DESKTOP CHROME" />
                </div>
                <p className="mt-2 text-[10px] text-muted-foreground">
                  On-device inference · Offline-ready
                </p>
                <p className="mt-3 flex items-center gap-1.5 text-[9px] text-muted-foreground">
                  <span className="size-1 rounded-full bg-cyan" /> Used when Chrome’s built-in model is ready
                </p>
              </div>
              <div className="mt-5 border-t pt-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Cloud size={17} className="text-violet-soft" />
                    <span className="text-xs font-semibold">Cloud AI</span>
                  </div>
                  <Unconfigured label="FIREBASE AI LOGIC" />
                </div>
                <p className="mt-2 text-[10px] text-muted-foreground">
                  Gemini · Advanced reasoning
                </p>
                <p className="mt-3 flex items-center gap-1.5 text-[9px] text-muted-foreground">
                  <span className="size-1 rounded-full bg-violet-soft" /> Used for chat, PDFs and when
                  the on-device model isn’t ready
                </p>
              </div>
              <Button asChild variant="outline" className="mt-5 w-full text-[10px]">
                <Link to="/settings">
                  AI preferences <ArrowUpRight size={12} />
                </Link>
              </Button>
            </div>
          </section>
          <section className="mt-6">
            <div className="section-heading">
              <h2>Your learning journey</h2>
              <GraduationCap size={15} className="text-muted-foreground" />
            </div>
            <div className="panel p-5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-muted-foreground">Overall accuracy</span>
                <span className="text-xs font-semibold text-violet-soft">{progress}%</span>
              </div>
              <progress
                aria-label="Overall learning accuracy"
                className="mt-3 h-1.5 w-full overflow-hidden rounded-full accent-primary"
                value={progress}
                max={100}
              />
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="border-r">
                  <p className="text-lg font-semibold">{data.cards.length}</p>
                  <p className="mt-1 text-[9px] text-muted-foreground">Flashcards to explore</p>
                </div>
                <div className="pl-2">
                  <p className="text-lg font-semibold">{data.quizzes.length}</p>
                  <p className="mt-1 text-[9px] text-muted-foreground">Quiz questions</p>
                </div>
              </div>
              <Button asChild variant="secondary" className="mt-5 w-full text-[10px]">
                <Link to="/learning">
                  <BookOpen size={13} />
                  Continue learning <ArrowRight size={12} />
                </Link>
              </Button>
            </div>
          </section>
          <div className="mt-6 flex items-center gap-3 border-t pt-5">
            <div className="icon-tile cyan shrink-0">
              <ShieldCheck />
            </div>
            <div>
              <p className="text-[11px] font-semibold">Built for your peace of mind</p>
              <p className="mt-1 text-[9px] leading-5 text-muted-foreground">
                Your vault lives on this device.
                <br />
                No accounts. No cloud uploads.
              </p>
            </div>
          </div>
        </div>
      </div>
      <NoteDetail
        note={data.notes.find((n) => n.id === selected)}
        onClose={() => setSelected(undefined)}
      />
    </>
  );
}
