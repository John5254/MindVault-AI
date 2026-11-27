import { useState } from "react";
import { BookOpen, FileText, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useVault } from "./vault-provider";
import { newId, validateNote, type Note } from "@/lib/vault-storage";

export function PageHeading({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="page-title">{title}</h1>
        <p className="page-description">{description}</p>
      </div>
      {action}
    </div>
  );
}
export function Unconfigured({ label = "NOT CONFIGURED" }: { label?: string }) {
  return (
    <span className="status-pill">
      <span className="status-dot" />
      {label}
    </span>
  );
}
export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty-state">
      <div className="icon-tile">
        <BookOpen />
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}
export function NewNoteButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="brand" onClick={() => setOpen(true)}>
        <Plus /> New note
      </Button>
      <NoteEditor open={open} onClose={() => setOpen(false)} />
    </>
  );
}
export function NoteEditor({
  open,
  onClose,
  note,
}: {
  open: boolean;
  onClose: () => void;
  note?: Note;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!value) onClose();
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{note ? "Edit knowledge" : "A new piece of knowledge"}</DialogTitle>
          <DialogDescription>Your ideas, saved in your local vault.</DialogDescription>
        </DialogHeader>
        {open && <NoteForm {...(note ? { note } : {})} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}
function NoteForm({ note, onClose }: { note?: Note; onClose: () => void }) {
  const { data, update, saving } = useVault();
  const [title, setTitle] = useState(note?.title ?? "");
  const [content, setContent] = useState(note?.content ?? "");
  const [category, setCategory] = useState(note?.category ?? "Personal");
  const [tags, setTags] = useState(note?.tags.join(", ") ?? "");
  const [error, setError] = useState("");
  async function save(event: React.FormEvent) {
    event.preventDefault();
    const invalid = validateNote(title, content);
    setError(invalid);
    if (invalid) return;
    const date = new Date().toISOString();
    const value: Note = {
      id: note?.id ?? newId(),
      title: title.trim(),
      content: content.trim(),
      category: category.trim() || "Personal",
      tags: [
        ...new Set(
          tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
        ),
      ],
      createdAt: note?.createdAt ?? date,
      updatedAt: date,
    };
    if (
      await update((d) => ({ ...d, notes: [value, ...d.notes.filter((n) => n.id !== value.id)] }))
    ) {
      toast.success("Note saved to your vault");
      onClose();
    }
  }
  return (
    <form onSubmit={save} className="form-stack mt-3">
      <label>
        <span className="field-label">Title</span>
        <input
          className="field"
          placeholder="What’s on your mind?"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={200}
          autoFocus
        />
      </label>
      <label>
        <span className="field-label">Knowledge</span>
        <textarea
          className="field min-h-48 resize-y"
          placeholder="Capture an idea, a discovery, or something worth remembering…"
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
      </label>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label>
          <span className="field-label">Category</span>
          <input
            className="field"
            list="categories"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            maxLength={80}
          />
          <datalist id="categories">
            {[
              ...new Set([
                "Personal",
                "Technology",
                "Science",
                "Design",
                "Learning",
                ...data.notes.map((n) => n.category),
              ]),
            ].map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </label>
        <label>
          <span className="field-label">Tags, separated by commas</span>
          <input
            className="field"
            placeholder="ideas, research"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
          />
        </label>
      </div>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" variant="brand" disabled={saving}>
          <Save />
          {saving ? "Saving…" : "Save note"}
        </Button>
      </div>
    </form>
  );
}
export function NoteCard({ note, onOpen }: { note: Note; onOpen: () => void }) {
  return (
    <article className="panel note-card">
      <div className="flex items-center justify-between">
        <div className="icon-tile">
          <FileText />
        </div>
        <span className="tag">{note.category}</span>
      </div>
      <Button
        variant="link"
        className="h-auto justify-start whitespace-normal p-0 text-left text-foreground"
        onClick={onOpen}
      >
        <h3>{note.title}</h3>
      </Button>
      <p>{note.content}</p>
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-4 text-[9px] text-muted-foreground">
        {note.tags.slice(0, 3).map((t) => (
          <span key={t}>#{t}</span>
        ))}
        <span className="ml-auto">
          {new Date(note.updatedAt).toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
          })}
        </span>
      </div>
    </article>
  );
}
export function NoteDetail({ note, onClose }: { note: Note | undefined; onClose: () => void }) {
  const { update, saving } = useVault();
  const [edit, setEdit] = useState(false);
  const [confirm, setConfirm] = useState(false);
  if (!note) return null;
  return (
    <>
      <Dialog
        open={!edit}
        onOpenChange={(value) => {
          if (!value) onClose();
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <div className="mb-2 flex gap-2">
              <span className="tag">{note.category}</span>
              {note.tags.map((t) => (
                <span className="tag" key={t}>
                  #{t}
                </span>
              ))}
            </div>
            <DialogTitle className="break-words text-xl">{note.title}</DialogTitle>
            <DialogDescription>
              Saved {new Date(note.createdAt).toLocaleDateString()}
            </DialogDescription>
          </DialogHeader>
          <div className="whitespace-pre-wrap break-words py-4 text-sm leading-8">
            {note.content}
          </div>
          {confirm ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
              <p className="text-xs text-muted-foreground">Permanently delete this note?</p>
              <div className="flex gap-2">
                <Button variant="ghost" onClick={() => setConfirm(false)}>
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  disabled={saving}
                  onClick={async () => {
                    if (
                      await update((d) => ({
                        ...d,
                        notes: d.notes.filter((n) => n.id !== note.id),
                      }))
                    ) {
                      toast.success("Note deleted");
                      onClose();
                    }
                  }}
                >
                  Delete note
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex justify-between border-t pt-4">
              <Button variant="ghost" onClick={() => setConfirm(true)}>
                <Trash2 />
                Delete
              </Button>
              <Button onClick={() => setEdit(true)}>Edit note</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
      <NoteEditor
        note={note}
        open={edit}
        onClose={() => {
          setEdit(false);
          onClose();
        }}
      />
    </>
  );
}
