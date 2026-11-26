import { useState } from "react";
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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeading, Unconfigured } from "@/components/vault-ui";
import { useVault } from "@/components/vault-provider";
import { validateAIInput } from "@/lib/vault-storage";
import { pageMeta } from "@/lib/page-meta";
export const Route = createFileRoute("/studio")({
  validateSearch: zodValidator(z.object({ input: z.string().optional() })),
  head: () =>
    pageMeta(
      "AI Studio",
      "Prepare summaries, concept explanations, key points, flashcards, and quizzes in MINDVAULT AI Studio. AI inference is not yet configured.",
    ),
  component: Studio,
});
const tools = [
  {
    name: "Summarize",
    icon: AlignLeft,
    subtitle: "The essentials, without the noise.",
    prompt: "Paste the material you’d like to summarize…",
  },
  {
    name: "Explain a concept",
    icon: Lightbulb,
    subtitle: "Make the complicated feel simple.",
    prompt: "What would you like to understand? Add context…",
  },
  {
    name: "Extract key points",
    icon: ListChecks,
    subtitle: "Find the ideas that matter most.",
    prompt: "Paste the text you’d like to break down…",
  },
  {
    name: "Generate flashcards",
    icon: Layers,
    subtitle: "Turn knowledge into lasting memory.",
    prompt: "Paste the material you’d like to learn…",
  },
  {
    name: "Generate quizzes",
    icon: GraduationCap,
    subtitle: "Put your understanding to the test.",
    prompt: "Paste the material for your quiz…",
  },
];
function Studio() {
  const search = Route.useSearch();
  const { data } = useVault();
  const [toolIndex, setToolIndex] = useState(0);
  const [input, setInput] = useState(search.input ?? "");
  const [source, setSource] = useState("");
  const [error, setError] = useState("");
  const [prepared, setPrepared] = useState(false);
  const [detail, setDetail] = useState("Balanced");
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
        <Unconfigured />
      </div>
      <div className="studio-tools mt-7">
        {tools.map((t, i) => (
          <Button
            key={t.name}
            variant="outline"
            className={i === toolIndex ? "tool-active" : ""}
            onClick={() => {
              setToolIndex(i);
              setPrepared(false);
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
              setPrepared(!invalid);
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
              <Button variant="brand" type="submit">
                <Sparkles />
                Prepare request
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
            <span className="status-pill">{prepared ? "REQUEST VALIDATED" : "AWAITING INPUT"}</span>
          </div>
          <div className="panel empty-state min-h-80">
            <div className="icon-tile">
              <Sparkles />
            </div>
            <h3>{prepared ? "Your request is ready" : "Room for your next insight"}</h3>
            <p>
              {prepared
                ? `${tool.name} · ${detail} · ${input.length.toLocaleString()} characters. Input validated locally. No AI request has been sent.`
                : "No output yet. Local and cloud AI are not configured."}
            </p>
            {prepared && (
              <div
                role="status"
                className="rounded-md border border-warning/25 bg-warning/5 p-4 text-xs leading-6 text-warning"
              >
                AI generation is unavailable until Firebase AI Logic is connected.
              </div>
            )}
          </div>
          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs">
                <Cpu size={16} className="text-cyan" />
                Local inference
              </span>
              <Unconfigured />
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs">
                <Cloud size={16} className="text-violet-soft" />
                Cloud inference
              </span>
              <Unconfigured />
            </div>
          </div>
          <p className="mt-6 flex items-start gap-2 border-t pt-5 text-[11px] leading-6 text-muted-foreground">
            <ShieldCheck size={17} className="mt-1 shrink-0 text-success" />
            Your input stays on this device. AI-generated content will only appear after a real
            inference connection is configured.
          </p>
          <Button asChild variant="link" className="mt-2 px-0">
            <Link to="/settings">
              AI preferences <ArrowUpRight />
            </Link>
          </Button>
        </section>
      </div>
    </>
  );
}
