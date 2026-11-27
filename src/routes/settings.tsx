import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  User,
  Palette,
  HardDrive,
  Sparkles,
  ShieldCheck,
  Cpu,
  Cloud,
  Download,
  Save,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useVault } from "@/components/vault-provider";
import { PageHeading, Unconfigured } from "@/components/vault-ui";
import { emptyVault, type Settings } from "@/lib/vault-storage";
import { pageMeta } from "@/lib/page-meta";
export const Route = createFileRoute("/settings")({
  head: () =>
    pageMeta(
      "Settings",
      "Manage your MINDVAULT profile, appearance, local storage, privacy, and future hybrid AI inference preferences.",
    ),
  component: SettingsPage,
});
function SettingsPage() {
  const { data, update, saving } = useVault();
  const [settings, setSettings] = useState(data.settings);
  const [clear, setClear] = useState(false);
  const [error, setError] = useState("");
  const bytes = new TextEncoder().encode(JSON.stringify(data)).byteLength;
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!settings.name.trim()) {
      setError("Please enter a display name.");
      return;
    }
    setError("");
    if (await update((d) => ({ ...d, settings: { ...settings, name: settings.name.trim() } })))
      toast.success("Preferences saved on this device");
  }
  function exportData() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `mindvault-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Vault backup downloaded");
  }
  return (
    <>
      <PageHeading
        title="Settings"
        description="Your workspace. Your preferences. Your peace of mind."
      />
      <form onSubmit={save} className="mt-8 max-w-4xl">
        <section className="border-b pb-7">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <User size={17} className="text-violet-soft" />
            Personal profile
          </h2>
          <div className="mt-6 flex items-center gap-4">
            <div className="avatar size-14 text-lg">{settings.name.slice(0, 2).toUpperCase()}</div>
            <div>
              <h3 className="text-sm font-semibold">{settings.name || "Your profile"}</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Local profile · No sign-in required
              </p>
            </div>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <label>
              <span className="field-label">Display name</span>
              <input
                className="field"
                value={settings.name}
                maxLength={50}
                onChange={(e) => setSettings({ ...settings, name: e.target.value })}
              />
            </label>
            <label>
              <span className="field-label">Email (optional, stored locally)</span>
              <input
                type="email"
                className="field"
                placeholder="you@example.com"
                value={settings.email}
                onChange={(e) => setSettings({ ...settings, email: e.target.value })}
              />
            </label>
          </div>
        </section>
        <section className="border-b py-7">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Palette size={17} className="text-cyan" />
            Appearance
          </h2>
          <div className="preference-row">
            <div>
              <h3>Midnight workspace</h3>
              <p>Violet highlights, cyan accents, and a quiet dark canvas.</p>
            </div>
            <div className="flex gap-1" aria-label="Midnight color palette">
              <span className="size-5 rounded-full border bg-background" />
              <span className="size-5 rounded-full bg-primary" />
              <span className="size-5 rounded-full bg-cyan" />
            </div>
          </div>
          <div className="preference-row">
            <div>
              <h3>Compact knowledge cards</h3>
              <p>A denser view for a growing vault.</p>
            </div>
            <Switch
              checked={settings.compact}
              onCheckedChange={(v) => setSettings({ ...settings, compact: v })}
              aria-label="Compact knowledge cards"
            />
          </div>
        </section>
        <section className="border-b py-7">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Sparkles size={17} className="text-violet-soft" />
            AI preferences
          </h2>
          <div className="preference-row">
            <div>
              <h3>Preferred inference mode</h3>
              <p>Saved for future Firebase AI Logic integration. Not active yet.</p>
            </div>
            <select
              className="field w-auto max-w-36"
              aria-label="Preferred inference mode"
              value={settings.aiPreference}
              onChange={(e) => {
                const value = e.target.value;
                if (value === "hybrid" || value === "local" || value === "cloud")
                  setSettings({ ...settings, aiPreference: value });
              }}
            >
              <option value="hybrid">Hybrid</option>
              <option value="local">Local only</option>
              <option value="cloud">Cloud only</option>
            </select>
          </div>
          <div className="preference-row">
            <span className="flex items-center gap-2 text-xs">
              <Cpu size={16} className="text-cyan" />
              Local inference
            </span>
            <Unconfigured label="DESKTOP CHROME" />
          </div>
          <div className="preference-row">
            <span className="flex items-center gap-2 text-xs">
              <Cloud size={16} className="text-violet-soft" />
              Cloud inference
            </span>
            <Unconfigured label="FIREBASE AI LOGIC" />
          </div>
        </section>
        <section className="border-b py-7">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <ShieldCheck size={17} className="text-success" />
            Privacy
          </h2>
          <div className="preference-row">
            <div>
              <h3>Local-first storage</h3>
              <p>Your knowledge is saved in this browser. No knowledge is uploaded.</p>
            </div>
            <span className="tag">ALWAYS ON</span>
          </div>
          <div className="preference-row">
            <div>
              <h3>Future usage analytics</h3>
              <p>Consent preference only. No analytics are collected in Phase 1.</p>
            </div>
            <Switch
              checked={settings.analytics}
              onCheckedChange={(v) => setSettings({ ...settings, analytics: v })}
              aria-label="Future usage analytics consent"
            />
          </div>
          <p className="mt-4 text-[11px] leading-6 text-muted-foreground">
            Local storage is not encrypted by the app. Anyone with access to this browser profile
            may access your vault. Clearing browser data removes it.
          </p>
        </section>
        {error && (
          <p role="alert" className="mt-5 text-xs text-destructive">
            {error}
          </p>
        )}
        <div className="my-6 flex justify-end">
          <Button type="submit" variant="brand" disabled={saving}>
            <Save />
            {saving ? "Saving…" : "Save preferences"}
          </Button>
        </div>
      </form>
      <section className="max-w-4xl border-t pt-7">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <HardDrive size={17} className="text-cyan" />
          Storage & data
        </h2>
        <div className="preference-row">
          <div>
            <h3>IndexedDB · This device</h3>
            <p>
              {(bytes / 1024).toFixed(1)} KB of knowledge data · {data.notes.length} notes ·{" "}
              {data.cards.length} flashcards · {data.quizzes.length} quiz questions
            </p>
          </div>
          <HardDrive size={20} className="shrink-0 text-muted-foreground" />
        </div>
        <div className="preference-row">
          <div>
            <h3>Keep a copy of your knowledge</h3>
            <p>Download your notes, learning materials, and preferences.</p>
          </div>
          <Button variant="outline" size="sm" onClick={exportData}>
            <Download />
            Export
          </Button>
        </div>
        <div className="preference-row">
          <div>
            <h3>Clear this workspace</h3>
            <p>Permanently remove all locally stored data.</p>
          </div>
          <Button variant="destructive" size="sm" onClick={() => setClear(true)}>
            <Trash2 />
            Clear data
          </Button>
        </div>
      </section>
      <Dialog open={clear} onOpenChange={setClear}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clear your entire workspace?</DialogTitle>
            <DialogDescription>
              This permanently deletes all notes, flashcards, quiz questions, revision history, and
              preferences on this device. Export a backup first if you want to keep them.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setClear(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={saving}
              onClick={async () => {
                const fresh = emptyVault();
                if (await update(() => fresh)) {
                  setSettings(fresh.settings);
                  setClear(false);
                  toast.success("Local workspace cleared");
                }
              }}
            >
              Delete all local data
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
