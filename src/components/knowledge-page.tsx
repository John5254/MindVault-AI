import { useState } from "react";
import { Search, FolderOpen, Network, LayoutGrid, List, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useVault } from "./vault-provider";
import { PageHeading, NewNoteButton, NoteCard, NoteDetail, EmptyState } from "./vault-ui";
import { filterNotes } from "@/lib/vault-storage";
export function KnowledgePage({
  explorer = false,
  initialQuery = "",
}: {
  explorer?: boolean;
  initialQuery?: string;
}) {
  const { data } = useVault();
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState("All categories");
  const [selected, setSelected] = useState<string>();
  const [list, setList] = useState(false);
  const categories = [...new Set(data.notes.map((n) => n.category))];
  const notes = filterNotes(data.notes, query, category);
  return (
    <>
      <PageHeading
        title={explorer ? "Knowledge Explorer" : "My Vault"}
        description={
          explorer
            ? "Find the connections. Rediscover what you know."
            : "A home for your ideas, insights, and everything worth keeping."
        }
        action={<NewNoteButton />}
      />
      {explorer && (
        <section className="mt-7 border-y py-6">
          <div className="flex items-center gap-3">
            <div className="icon-tile cyan">
              <Network />
            </div>
            <div>
              <h2 className="text-sm font-semibold">Your knowledge, connected</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {data.notes.length} notes · {categories.length} categories ·{" "}
                {new Set(data.notes.flatMap((n) => n.tags)).size} unique tags
              </p>
            </div>
          </div>
          {data.notes.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {[...new Set(data.notes.flatMap((n) => n.tags))].map((t) => (
                <Button
                  key={t}
                  size="sm"
                  variant={query === t ? "default" : "secondary"}
                  onClick={() => setQuery(query === t ? "" : t)}
                >
                  #{t}
                </Button>
              ))}
            </div>
          )}
        </section>
      )}
      <div className="my-7 flex flex-wrap items-center gap-3">
        <div className="relative min-w-48 flex-1">
          <Search className="absolute left-3 top-3 text-muted-foreground" size={15} />
          <input
            className="field pl-10"
            aria-label="Search notes"
            placeholder="Search titles, notes, or tags…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <select
          className="field w-auto max-w-full"
          aria-label="Filter by category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option>All categories</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <div className="flex rounded-md border p-1">
          <Button
            size="icon"
            variant={list ? "ghost" : "secondary"}
            aria-label="Grid view"
            title="Grid view"
            onClick={() => setList(false)}
          >
            <LayoutGrid />
          </Button>
          <Button
            size="icon"
            variant={list ? "secondary" : "ghost"}
            aria-label="List view"
            title="List view"
            onClick={() => setList(true)}
          >
            <List />
          </Button>
        </div>
      </div>
      <div className="section-heading">
        <h2 className="flex items-center gap-2">
          <FolderOpen size={16} className="text-violet-soft" />
          {category === "All categories" ? "All knowledge" : category}
          <span className="text-xs font-normal text-muted-foreground">{notes.length}</span>
        </h2>
        <span className="text-[10px] text-muted-foreground">Recently updated</span>
      </div>
      {notes.length ? (
        list ? (
          <div className="panel">
            {notes.map((n) => (
              <Button
                key={n.id}
                variant="ghost"
                className="h-auto w-full justify-start gap-4 rounded-none border-b p-5 last:border-0"
                onClick={() => setSelected(n.id)}
              >
                <FileText className="shrink-0 text-violet-soft" />
                <span className="min-w-0 flex-1 truncate text-left text-xs">{n.title}</span>
                <span className="tag max-w-28 truncate">{n.category}</span>
              </Button>
            ))}
          </div>
        ) : (
          <div className="page-grid">
            {notes.map((n) => (
              <NoteCard key={n.id} note={n} onOpen={() => setSelected(n.id)} />
            ))}
          </div>
        )
      ) : (
        <div className="panel">
          <EmptyState
            title={
              query || category !== "All categories"
                ? "No matching knowledge"
                : "Make room for your next great idea"
            }
            description={
              query || category !== "All categories"
                ? "Try a different search or category."
                : "Capture your first note. Your future self will thank you."
            }
            action={
              query || category !== "All categories" ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setQuery("");
                    setCategory("All categories");
                  }}
                >
                  Clear filters
                </Button>
              ) : (
                <NewNoteButton />
              )
            }
          />
        </div>
      )}
      <NoteDetail
        key={selected}
        note={data.notes.find((n) => n.id === selected)}
        onClose={() => setSelected(undefined)}
      />
    </>
  );
}
