import { createFileRoute } from "@tanstack/react-router";
import { KnowledgePage } from "@/components/knowledge-page";
import { pageMeta } from "@/lib/page-meta";
export const Route = createFileRoute("/vault")({
  head: () =>
    pageMeta(
      "My Vault",
      "Capture, organize, and retrieve your private notes, categories, and tags in your local MINDVAULT knowledge vault.",
    ),
  component: () => <KnowledgePage />,
});
