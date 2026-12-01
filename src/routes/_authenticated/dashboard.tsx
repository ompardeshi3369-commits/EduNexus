import { CampusBackground } from "@/components/campus-background";
import { DashboardCommandPalette } from "@/components/dashboard-command";
import { UserAvatar } from "@/components/user-avatar";
import { ThemeToggle } from "@/components/theme-toggle";
import { useEffect, useRef, useState } from "react";
import { Link, Navigate, Outlet, createFileRoute, useLocation, useNavigate, useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ClipboardList,
  Copy,
  GraduationCap,
  LayoutDashboard,
  LibraryBig,
  Loader2,
  LogOut,
  Menu,
  Search,
  Sparkles,
  UserCheck,
  UserRound,
  X,
} from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { supabase } from "@/integrations/supabase/client";
import { useMe, primaryRole, ROLE_LABEL } from "@/hooks/use-me";
import { CAMPUS_MODULES } from "@/lib/modules";
import { cn } from "@/lib/utils";
import { NoticeBell } from "@/components/notices";
import logo from "@/assets/edunexus-logo.png";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: DashboardLayout,
});

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/dashboard/modules/my-time-table", label: "My Time Table", icon: CalendarDays },
  { to: "/dashboard/modules/attendance", label: "Attendance", icon: UserCheck },
  { to: "/dashboard/modules/resource-sharing", label: "Resource Sharing", icon: LibraryBig },
  { to: "/dashboard/modules/assignment", label: "Assignments", icon: ClipboardList },
  { to: "/dashboard/modules/examination", label: "Examinations", icon: GraduationCap },
  { to: "/dashboard/profile", label: "My Profile", icon: UserRound },
] as const;

function currentPageTitle(pathname: string, roleLabel: string): { title: string; section: string } {
  const clean = pathname.replace(/\/$/, "");
  if (clean === "/dashboard") return { title: `${roleLabel} Dashboard`, section: "Overview" };
  if (clean === "/dashboard/profile") return { title: "My Profile", section: "Account" };
  const modMatch = clean.match(/^\/dashboard\/modules\/([^/]+)$/);
  if (modMatch?.[1]) {
    const mod = CAMPUS_MODULES.find((m) => m.slug === modMatch[1]);
    if (mod) return { title: mod.title, section: "Module" };
  }
  return { title: `${roleLabel} Portal`, section: "Workspace" };
}

function DashboardLayout() {
  const me = useMe();
  const navigate = useNavigate();
  const router = useRouter();
  const pathname = useLocation({ select: (l) => l.pathname });
  const queryClient = useQueryClient();
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [copiedRoll, setCopiedRoll] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [todayLabel, setTodayLabel] = useState("");

  useEffect(() => {
    setCollapsed(window.localStorage.getItem("edunexus-sidebar") === "collapsed");
    setTodayLabel(
      new Date().toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
      }),
    );
  }, []);

  function toggleCollapsed() {
    setCollapsed((value) => {
      window.localStorage.setItem("edunexus-sidebar", value ? "open" : "collapsed");
      return !value;
    });
  }

  function handleCopyRoll(e: React.MouseEvent, rollNo: string) {
    e.preventDefault();
    e.stopPropagation();
    void navigator.clipboard?.writeText(rollNo);
    setCopiedRoll(true);
    setTimeout(() => setCopiedRoll(false), 1600);
  }

  if (me.loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background">
        <span className="icon-tile animate-pulse-ring flex h-16 w-16 items-center justify-center rounded-2xl">
          <Loader2 className="h-7 w-7 animate-spin" />
        </span>
        <p className="text-sm text-muted-foreground">Opening your campus portal…</p>
      </div>
    );
  }

  if (!me.user) return null;

  const role = primaryRole(me.roles);
  if (role === "admin") return <Navigate to="/admin" replace />;
  if (role === "faculty") return <Navigate to="/faculty" replace />;
  const displayName = me.profile?.full_name || me.user.email || "Member";
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
  const avatarUrl = me.profile?.avatar_url;
  const { title: pageTitle, section: pageSection } = currentPageTitle(pathname, ROLE_LABEL[role]);
  const degreeSummary = [
    me.profile?.program || me.profile?.department || (role === "student" ? "MCA" : ROLE_LABEL[role]),
    me.profile?.division ? `Div ${me.profile.division}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="relative min-h-screen overflow-x-clip bg-background">
      <CampusBackground />

      <div className="relative z-10 mx-auto flex max-w-[1500px]">
        {/* Sidebar — desktop */}
        <aside
          className={cn(
            "glass-sidebar sticky top-4 z-40 m-4 hidden h-[calc(100vh-2rem)] shrink-0 flex-col rounded-[1.75rem] lg:flex",
            collapsed ? "w-[76px]" : "w-72",
          )}
        >
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expand menu" : "Collapse menu"}
            className="glass-sidebar-toggle absolute -right-3 top-7 z-10 flex h-7 w-7 items-center justify-center rounded-full"
          >
            <ChevronLeft className={cn("h-4 w-4 transition-transform duration-500", collapsed && "rotate-180")} />
          </button>
          <SidebarContent
            collapsed={collapsed}
            role={role}
            initials={initials}
            avatarUrl={avatarUrl}
            displayName={displayName}
            email={me.user.email ?? ""}
            onSignOut={handleSignOut}
          />
        </aside>

        <div className="min-w-0 flex-1">
          {/* Floating Liquid-Glass Command Header */}
          <header className="sticky top-4 z-30 mx-4 mt-4 md:mx-8">
            <div className="dashboard-header-dock flex items-center justify-between gap-3 rounded-[1.5rem] px-3.5 py-2.5 md:px-5">
              {/* Left: Mobile toggle + Dynamic breadcrumb + Title */}
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMenuOpen(true)}
                  className="icon-tile flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition hover:border-primary/40 lg:hidden"
                  aria-label="Open menu"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <div className="min-w-0 leading-tight">
                  <div className="mb-0.5 flex items-center gap-1.5 text-[10px] font-bold tracking-[0.2em] uppercase">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_8px_var(--primary)]" />
                    <span className="text-primary">EDUNEXUS</span>
                    <span className="text-muted-foreground/50">/</span>
                    <span className="text-muted-foreground">{pageSection}</span>
                    {todayLabel && (
                      <span className="hidden rounded-full border border-border/60 bg-background/50 px-2 py-px text-[9px] font-semibold tracking-normal text-muted-foreground normal-case xl:inline-flex">
                        {todayLabel}
                      </span>
                    )}
                  </div>
                  <h1 className="truncate font-display text-base font-bold tracking-tight text-foreground md:text-lg">
                    {pageTitle}
                  </h1>
                </div>
              </div>

              {/* Center: Quick-Jump Command Bar trigger (desktop & tablet) */}
              <button
                type="button"
                onClick={() => setCommandOpen(true)}
                className="group hidden max-w-xs flex-1 items-center justify-between gap-3 rounded-2xl border border-border/60 bg-background/45 px-3.5 py-2 text-xs text-muted-foreground transition-all duration-200 hover:border-primary/45 hover:bg-background/75 hover:text-foreground hover:shadow-sm md:flex"
              >
                <span className="flex items-center gap-2 truncate">
                  <Search className="h-3.5 w-3.5 shrink-0 text-primary/80 transition-transform group-hover:scale-110" />
                  <span className="truncate">Quick jump to module…</span>
                </span>
                <kbd className="inline-flex shrink-0 items-center gap-0.5 rounded-lg border border-border/70 bg-muted/60 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground">
                  Ctrl K
                </kbd>
              </button>

              {/* Right: Utility icons + Interactive Identity Dock */}
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCommandOpen(true)}
                  aria-label="Quick search"
                  className="icon-tile flex h-9 w-9 items-center justify-center rounded-xl transition hover:border-primary/40 md:hidden"
                >
                  <Search className="h-4 w-4" />
                </button>

                <NoticeBell />
                <ThemeToggle className="h-10 w-10 rounded-xl" />

                <span className="mx-0.5 hidden h-6 w-px bg-border/60 sm:block" aria-hidden="true" />

                <Popover open={profileMenuOpen} onOpenChange={setProfileMenuOpen}>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      className="group flex items-center gap-2.5 rounded-2xl border border-border/60 bg-background/55 p-1 pr-2.5 text-left transition-all duration-200 hover:border-primary/45 hover:bg-background/85 hover:shadow-md sm:pr-3"
                    >
                      <div className="relative">
                        <UserAvatar
                          avatarUrl={avatarUrl}
                          initials={initials}
                          size="md"
                          className="h-9 w-9 ring-2 ring-primary/25 transition group-hover:ring-primary/60"
                        />
                        <span
                          className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-emerald-500"
                          title="Active session"
                        />
                      </div>

                      <div className="hidden min-w-0 sm:block">
                        <div className="flex items-center gap-1.5">
                          <span className="max-w-[140px] truncate text-[13px] font-semibold tracking-tight text-foreground">
                            {displayName}
                          </span>
                          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180" />
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] leading-none">
                          {role === "student" && me.profile?.roll_no ? (
                            <span
                              role="button"
                              tabIndex={0}
                              onClick={(e) => handleCopyRoll(e, me.profile!.roll_no!)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  handleCopyRoll(e as unknown as React.MouseEvent, me.profile!.roll_no!);
                                }
                              }}
                              title="Click to copy registration number"
                              className="inline-flex items-center gap-1 rounded-md bg-primary/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary transition hover:bg-primary/20"
                            >
                              {me.profile.roll_no}
                              {copiedRoll ? (
                                <Check className="h-2.5 w-2.5 text-emerald-500" />
                              ) : (
                                <Copy className="h-2.5 w-2.5 opacity-60" />
                              )}
                            </span>
                          ) : null}
                          <span className="truncate font-medium text-muted-foreground">{degreeSummary}</span>
                        </div>
                      </div>
                    </button>
                  </PopoverTrigger>

                  <PopoverContent
                    align="end"
                    sideOffset={10}
                    className="w-72 rounded-2xl border-border/70 bg-card/95 p-2 shadow-2xl backdrop-blur-2xl"
                  >
                    <div className="flex items-center gap-3 rounded-xl bg-muted/45 p-3">
                      <UserAvatar avatarUrl={avatarUrl} initials={initials} size="md" className="ring-2 ring-primary/30" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">{displayName}</p>
                        <p className="truncate text-[11px] text-muted-foreground">{me.user.email}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-500">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Active
                          </span>
                          {me.profile?.roll_no && (
                            <span className="rounded-md bg-primary/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
                              {me.profile.roll_no}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="mt-2 space-y-1">
                      <Link
                        to="/dashboard/profile"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-foreground transition hover:bg-primary/10 hover:text-primary"
                      >
                        <UserRound className="h-4 w-4" />
                        Profile & Photo Settings
                      </Link>
                      {me.profile?.roll_no && (
                        <button
                          type="button"
                          onClick={(e) => handleCopyRoll(e, me.profile!.roll_no!)}
                          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-foreground transition hover:bg-muted/70"
                        >
                          <span className="flex items-center gap-2.5">
                            {copiedRoll ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                            {copiedRoll ? "Registration No. copied!" : "Copy Registration No."}
                          </span>
                          <span className="font-mono text-[10px] text-muted-foreground">{me.profile.roll_no}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          setCommandOpen(true);
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-foreground transition hover:bg-muted/70"
                      >
                        <span className="flex items-center gap-2.5">
                          <Sparkles className="h-4 w-4 text-primary" />
                          Quick Jump Palette
                        </span>
                        <kbd className="rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                          Ctrl K
                        </kbd>
                      </button>
                    </div>

                    <div className="mt-2 border-t border-border/60 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          void handleSignOut();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-destructive transition hover:bg-destructive/10"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign out
                      </button>
                    </div>
                  </PopoverContent>
                </Popover>
              </div>
            </div>
          </header>

          <main className="px-4 pb-16 pt-6 md:px-8">
            {pathname.replace(/\/$/, "") !== "/dashboard" && (
              <button
                type="button"
                onClick={() => (window.history.length > 1 ? router.history.back() : navigate({ to: "/dashboard" }))}
                className="mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-background/70 px-4 py-2 text-sm font-semibold transition hover:border-primary/50 hover:text-primary"
              >
                <ArrowLeft className="h-4 w-4" /> Back
              </button>
            )}
            <Outlet />
          </main>
        </div>
      </div>

      <DashboardCommandPalette
        open={commandOpen}
        onOpenChange={setCommandOpen}
        rollNo={me.profile?.roll_no}
        onSignOut={() => void handleSignOut()}
      />

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-foreground/30 backdrop-blur-sm" onClick={() => setMenuOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col border-r border-border/60 bg-glass-strong backdrop-blur-2xl">
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="absolute right-3 top-3 rounded-full border border-border p-1.5"
              aria-label="Close menu"
            >
              <X className="h-4 w-4" />
            </button>
            <SidebarContent
              role={role}
              initials={initials}
              avatarUrl={avatarUrl}
              displayName={displayName}
              email={me.user.email ?? ""}
              onSignOut={handleSignOut}
              onNavigate={() => setMenuOpen(false)}
            />
          </aside>
        </div>
      )}
    </div>
  );
}

function SidebarContent({
  role,
  initials,
  avatarUrl,
  displayName,
  email,
  onSignOut,
  onNavigate,
  collapsed = false,
}: {
  collapsed?: boolean | undefined;
  role: ReturnType<typeof primaryRole>;
  initials: string;
  avatarUrl?: string | null | undefined;
  displayName: string;
  email: string;
  onSignOut: () => void;
  onNavigate?: (() => void) | undefined;
}) {
  const navRef = useRef<HTMLElement>(null);
  const [pill, setPill] = useState<{ top: number; height: number } | null>(null);
  function movePill(target: HTMLElement) {
    setPill({ top: target.offsetTop, height: target.offsetHeight });
  }
  return (
    <>
      <Link to="/" className={cn("flex items-center gap-3 py-5 transition-all duration-500", collapsed ? "justify-center px-0" : "px-5")}>
        <img src={logo} alt="EduNexus logo" className="h-10 w-10 shrink-0 rounded-xl" width={40} height={40} />
        <span className={cn("sidebar-fade leading-tight", collapsed && "sidebar-hidden")}>
          <span className="block font-display font-semibold">EduNexus</span>
          <span className="block whitespace-nowrap text-[9px] tracking-[0.3em] text-muted-foreground">LEARN · GROW · CONNECT</span>
        </span>
      </Link>

      <div className={cn("mb-4 rounded-2xl border border-border/50 bg-background/40 transition-all duration-500", collapsed ? "mx-auto p-1" : "mx-4 p-4")}>
        <div className="flex items-center gap-3">
          <UserAvatar avatarUrl={avatarUrl} initials={initials} size={collapsed ? "sm" : "md"} />
          <span className={cn("sidebar-fade min-w-0 leading-tight", collapsed && "sidebar-hidden")}>
            <span className="block truncate text-sm font-semibold">{displayName}</span>
            <span className="block truncate text-[11px] text-muted-foreground">{email}</span>
          </span>
        </div>
        {!collapsed && (
          <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[10px] font-bold tracking-widest text-primary">
            {ROLE_LABEL[role].toUpperCase()}
          </span>
        )}
      </div>

      {!collapsed && <p className="px-6 pb-2 text-[10px] font-bold tracking-[0.25em] text-muted-foreground">MAIN</p>}
      <nav ref={navRef} onMouseLeave={() => setPill(null)} className="relative flex-1 space-y-1 px-3 text-sm">
        <span
          aria-hidden="true"
          className="glass-sidebar-pill pointer-events-none absolute left-3 right-3 rounded-xl"
          style={{ transform: `translateY(${pill?.top ?? 0}px)`, height: pill?.height ?? 0, opacity: pill ? 1 : 0 }}
        />
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            activeOptions={{ exact: item.to === "/dashboard" }}
            activeProps={{ className: "nav-item-active" }}
            onClick={onNavigate}
            onMouseEnter={(event) => movePill(event.currentTarget)}
            onFocus={(event) => movePill(event.currentTarget)}
            aria-label={collapsed ? item.label : undefined}
            className={cn("group relative z-[1] flex items-center gap-3 rounded-xl py-2.5 font-medium text-muted-foreground transition-colors duration-200 hover:text-foreground", collapsed ? "justify-center px-0" : "px-3")}
          >
            <item.icon className="h-4.5 w-4.5 shrink-0 transition-transform duration-300 group-hover:scale-110" />
            <span className={cn("sidebar-fade whitespace-nowrap", collapsed && "sidebar-hidden")}>{item.label}</span>
            {collapsed && <span className="glass-sidebar-tip pointer-events-none absolute left-full ml-4 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold">{item.label}</span>}
          </Link>
        ))}
      </nav>

      <div className={cn("py-5", collapsed ? "px-3" : "px-5")}>
        <button
          type="button"
          onClick={onSignOut}
          aria-label="Sign out"
          className={cn("flex w-full items-center gap-2 rounded-full border border-border/60 py-2.5 text-sm font-semibold transition hover:border-destructive/50 hover:text-destructive", collapsed ? "justify-center px-0" : "px-4")}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && "Sign out"}
        </button>
      </div>
    </>
  );
}
