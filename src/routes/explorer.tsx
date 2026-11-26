import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { zodValidator } from "@tanstack/zod-adapter";
import { KnowledgePage } from "@/components/knowledge-page";
import { pageMeta } from "@/lib/page-meta";
export const Route = createFileRoute("/explorer")({
  validateSearch: zodValidator(z.object({ q: z.string().optional() })),
  head: () =>
    pageMeta(
      "Knowledge Explorer",
      "Discover saved knowledge by title, content, category, and tag. Connect your ideas with MINDVAULT AI.",
    ),
  component: Explorer,
});
function Explorer() {
  const { q } = Route.useSearch();
  return <KnowledgePage key={q ?? ""} explorer initialQuery={q ?? ""} />;
}
