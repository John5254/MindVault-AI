import { useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  BrainCircuit,
  LayoutDashboard,
  FolderOpen,
  Sparkles,
  GraduationCap,
  Network,
  Settings,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  ShieldCheck,
  ChevronDown,
  HardDrive,
  Bell,
  ArrowUpRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useVault } from "./vault-provider";
const items = [
  { label: "Overview", to: "/" as const, icon: LayoutDashboard },
  { label: "My Vault", to: "/vault" as const, icon: FolderOpen },
  { label: "AI Studio", to: "/studio" as const, icon: Sparkles },
  { label: "Learning Lab", to: "/learning" as const, icon: GraduationCap },
  { label: "Knowledge Explorer", to: "/explorer" as const, icon: Network },
  { label: "Settings", to: "/settings" as const, icon: Settings },
];
export function AppShell({ children }: { children: React.ReactNode }) {
  const { data, loading, error, reload } = useVault();
  const [collapsed, setCollapsed] = useState(false);
  const [menu, setMenu] = useState(false);
  const [query, setQuery] = useState("");
  const [notifications, setNotifications] = useState(false);
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  const current = items.find((i) => i.to === pathname)?.label ?? "Overview";
  return (
    <div
      className={`app-shell ${collapsed ? "collapsed" : ""} ${menu ? "menu-open" : ""} ${data.settings.compact ? "compact" : ""}`}
    >
      {menu && (
        <div
          className="fixed inset-0 z-30 bg-background/80 backdrop-blur-sm md:hidden"
          onClick={() => setMenu(false)}
        />
      )}
      <aside className="side-rail">
        <Link to="/" className="brand" onClick={() => setMenu(false)}>
          <BrainCircuit className="brand-mark" />
          <div className="brand-text">
            <div className="brand-name">
              MINDVAULT<span>AI</span>
            </div>
            <div className="brand-caption">YOUR PERSONAL KNOWLEDGE OS</div>
          </div>
        </Link>
        <p className="nav-label">WORKSPACE</p>
        <nav>
          {items.map((i) => (
            <Link
              key={i.to}
              to={i.to}
              className={`nav-item ${pathname === i.to ? "active" : ""}`}
              title={i.label}
              onClick={() => setMenu(false)}
            >
              <i.icon />
              <span className="nav-text">{i.label}</span>
            </Link>
          ))}
        </nav>
        <div className="rail-bottom">
          <div className="local-badge">
            <div className="flex items-center gap-2 text-[10px] font-semibold">
              <ShieldCheck size={14} className="text-success" />
              Your knowledge stays yours
            </div>
            <p className="mt-2 text-[9px] leading-5 text-muted-foreground">
              Stored locally. Private by default.
            </p>
            <div className="mt-3 flex items-center gap-2 border-t pt-3 text-[9px] text-muted-foreground">
              <HardDrive size={12} />
              Local workspace
              <span className="ml-auto size-1.5 rounded-full bg-success" />
            </div>
          </div>
          <Button
            asChild
            variant="ghost"
            className="profile h-auto w-full justify-start gap-3 px-2 py-3"
          >
            <Link to="/settings" onClick={() => setMenu(false)}>
              <span className="avatar">{data.settings.name.slice(0, 2).toUpperCase()}</span>
              <span className="profile-text flex-1 text-left">
                <span className="block text-[11px] font-semibold">{data.settings.name}</span>
                <span className="block pt-1 text-[9px] text-muted-foreground">
                  Personal workspace
                </span>
              </span>
              <ChevronDown size={14} className="profile-text text-muted-foreground" />
            </Link>
          </Button>
        </div>
      </aside>
      <div className="app-main">
        <header className="topbar">
          <div className="flex items-center gap-3">
            <Button
              size="icon"
              variant="ghost"
              className="hidden md:inline-flex"
              title={collapsed ? "Expand navigation" : "Collapse navigation"}
              aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
              onClick={() => setCollapsed((v) => !v)}
            >
              {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="md:hidden"
              aria-label={menu ? "Close navigation" : "Open navigation"}
              onClick={() => setMenu((v) => !v)}
            >
              {menu ? <X /> : <Menu />}
            </Button>
            <span className="hidden text-xs text-muted-foreground lg:inline">
              Workspace <span className="mx-3 text-border">/</span>
              <span className="text-foreground">{current}</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <form
              className="top-search"
              onSubmit={(e) => {
                e.preventDefault();
                void navigate({ to: "/explorer", search: { q: query } });
              }}
            >
              <Search size={14} />
              <input
                aria-label="Search your knowledge"
                placeholder="Search your knowledge…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <kbd className="shrink-0 rounded border px-1 text-[9px]">↵</kbd>
            </form>
            <Button
              size="icon"
              variant="ghost"
              aria-label="Notifications"
              title="Notifications"
              onClick={() => setNotifications(true)}
            >
              <Bell className="text-muted-foreground" />
            </Button>
            <Link to="/settings" className="avatar hidden sm:grid" aria-label="Open profile">
              {data.settings.name.slice(0, 2).toUpperCase()}
            </Link>
          </div>
        </header>
        <main className="page-content">
          {error ? (
            <div className="panel empty-state">
              <h1 className="page-title">Your vault needs attention</h1>
              <p role="alert">{error}</p>
              <Button onClick={reload}>Try again</Button>
            </div>
          ) : loading ? (
            <div role="status" className="space-y-6">
              <div className="h-12 w-1/2 animate-pulse rounded bg-muted" />
              <div className="h-52 animate-pulse rounded bg-muted" />
              <p className="text-xs text-muted-foreground">Opening your local vault…</p>
            </div>
          ) : (
            children
          )}
          <footer className="footer-line">
            <span>
              MINDVAULT AI <span className="mx-2">·</span> Your knowledge. Your intelligence. Always
              accessible.
            </span>
            <span className="flex items-center gap-1">
              <span className="size-1 rounded-full bg-success" /> Local-first workspace{" "}
              <span className="mx-2">·</span> Phase 01
            </span>
          </footer>
        </main>
      </div>
      <Dialog open={notifications} onOpenChange={setNotifications}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>You’re all caught up</DialogTitle>
            <DialogDescription>
              There are no new notifications in your local workspace.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-start gap-3 rounded-md border p-4">
            <ShieldCheck className="mt-1 text-success" size={20} />
            <div>
              <h3 className="text-sm font-semibold">Phase 1 workspace</h3>
              <p className="mt-2 text-xs leading-6 text-muted-foreground">
                Notes and learning materials are saved on this device. Local and cloud AI are not
                configured.
              </p>
              <Button
                asChild
                variant="link"
                className="mt-2 px-0"
                onClick={() => setNotifications(false)}
              >
                <Link to="/settings">
                  View settings <ArrowUpRight />
                </Link>
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
