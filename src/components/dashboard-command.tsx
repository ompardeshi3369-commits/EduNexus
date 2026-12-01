import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, Check, Copy, LogOut, Moon, Search, Sparkles, Sun, UserRound } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { CAMPUS_MODULES } from "@/lib/modules";
import { cn } from "@/lib/utils";

type CommandItem = {
  id: string;
  label: string;
  sub: string;
  section: "Modules" | "Quick Actions";
  icon: React.ComponentType<{ className?: string }>;
  keywords: string;
  onSelect: () => void;
};

export function DashboardCommandPalette({
  open,
  onOpenChange,
  rollNo,
  onSignOut,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rollNo?: string | null | undefined;
  onSignOut: () => void;
}) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [copiedRoll, setCopiedRoll] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setSelectedIndex(0);
      setCopiedRoll(false);
    }
  }, [open]);

  const items = useMemo<CommandItem[]>(() => {
    const liveModules: CommandItem[] = CAMPUS_MODULES.flatMap((mod) => {
      if (mod.status !== "live" || !mod.destination) return [];
      const to = mod.destination;
      return [
        {
          id: `mod-${mod.slug}`,
          label: mod.title,
          sub: mod.sub,
          section: "Modules",
          icon: mod.icon,
          keywords: `${mod.title} ${mod.sub} ${mod.description} ${(mod.links ?? []).join(" ")}`.toLowerCase(),
          onSelect: () => {
            onOpenChange(false);
            void navigate({ to });
          },
        },
      ];
    });

    const isDark = typeof document !== "undefined" && document.documentElement.classList.contains("dark");
    const actions: CommandItem[] = [
      {
        id: "action-profile",
        label: "My Profile & Photo",
        sub: "Edit profile photo, details and roll number",
        section: "Quick Actions",
        icon: UserRound,
        keywords: "profile photo avatar details edit",
        onSelect: () => {
          onOpenChange(false);
          void navigate({ to: "/dashboard/profile" });
        },
      },
      ...(rollNo
        ? [
            {
              id: "action-copy-roll",
              label: copiedRoll ? "Roll Number Copied!" : `Copy Roll No (${rollNo})`,
              sub: "Copy your official registration number to clipboard",
              section: "Quick Actions" as const,
              icon: copiedRoll ? Check : Copy,
              keywords: `copy roll registration ${rollNo.toLowerCase()}`,
              onSelect: () => {
                void navigator.clipboard?.writeText(rollNo);
                setCopiedRoll(true);
                setTimeout(() => {
                  setCopiedRoll(false);
                  onOpenChange(false);
                }, 600);
              },
            },
          ]
        : []),
      {
        id: "action-theme",
        label: isDark ? "Switch to Light Theme" : "Switch to Dark Theme",
        sub: "Toggle EduNexus light and dark appearance",
        section: "Quick Actions",
        icon: isDark ? Sun : Moon,
        keywords: "theme dark light mode appearance toggle",
        onSelect: () => {
          const next = !document.documentElement.classList.contains("dark");
          document.documentElement.classList.toggle("dark", next);
          try {
            localStorage.setItem("edunexus-theme", next ? "dark" : "light");
          } catch {
            // ignore storage errors
          }
          onOpenChange(false);
        },
      },
      {
        id: "action-signout",
        label: "Sign Out",
        sub: "End your current portal session",
        section: "Quick Actions",
        icon: LogOut,
        keywords: "sign out logout exit",
        onSelect: () => {
          onOpenChange(false);
          onSignOut();
        },
      },
    ];

    return [...liveModules, ...actions];
  }, [copiedRoll, navigate, onOpenChange, onSignOut, rollNo]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.sub.toLowerCase().includes(q) ||
        item.keywords.includes(q),
    );
  }, [items, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  function handleKeyDown(event: React.KeyboardEvent) {
    if (!filtered.length) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setSelectedIndex((i) => (i + 1) % filtered.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setSelectedIndex((i) => (i - 1 + filtered.length) % filtered.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      filtered[selectedIndex]?.onSelect();
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden border-border/70 bg-card/95 p-0 shadow-2xl backdrop-blur-2xl sm:max-w-xl sm:rounded-3xl">
        <DialogTitle className="sr-only">Quick jump command palette</DialogTitle>
        <div className="flex items-center gap-3 border-b border-border/60 py-3.5 pl-4 pr-12">
          <Search className="h-4.5 w-4.5 shrink-0 text-primary" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Jump to a module, timetable, profile, or action…"
            className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          <kbd className="hidden rounded-md border border-border/70 bg-muted/60 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground sm:inline-block">
            ESC
          </kbd>
        </div>

        <div className="max-h-[360px] overflow-y-auto p-2.5">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <Sparkles className="h-6 w-6 text-muted-foreground/50" />
              <p className="mt-2 text-sm font-medium text-muted-foreground">No matching modules or actions</p>
            </div>
          ) : (
            (["Modules", "Quick Actions"] as const).map((section) => {
              const sectionItems = filtered.filter((item) => item.section === section);
              if (!sectionItems.length) return null;
              return (
                <div key={section} className="mb-2 last:mb-0">
                  <p className="px-3 py-1.5 text-[10px] font-bold tracking-[0.22em] text-muted-foreground uppercase">
                    {section}
                  </p>
                  <div className="space-y-0.5">
                    {sectionItems.map((item) => {
                      const idx = filtered.indexOf(item);
                      const active = idx === selectedIndex;
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onMouseEnter={() => setSelectedIndex(idx)}
                          onClick={item.onSelect}
                          className={cn(
                            "flex w-full items-center justify-between gap-3 rounded-2xl px-3 py-2.5 text-left transition-all duration-150",
                            active
                              ? "bg-primary/12 text-foreground ring-1 ring-primary/25"
                              : "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span
                              className={cn(
                                "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors",
                                active ? "bg-primary text-primary-foreground shadow-xs" : "bg-muted/70 text-foreground/80",
                              )}
                            >
                              <Icon className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-foreground">{item.label}</p>
                              <p className="truncate text-xs text-muted-foreground">{item.sub}</p>
                            </div>
                          </div>
                          {active && <ArrowRight className="h-4 w-4 shrink-0 text-primary" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border/50 bg-muted/30 px-4 py-2 text-[11px] text-muted-foreground">
          <span>Use ↑↓ to navigate · Enter to open</span>
          <span className="font-semibold text-primary/90">EduNexus Command</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
