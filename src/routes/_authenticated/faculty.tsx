import { createFileRoute, Link, Navigate, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { BookOpen, CalendarDays, ClipboardCheck, LogOut, Users, UserRound, ArrowRight, Library, Bell } from "lucide-react";
import { CampusBackground } from "@/components/campus-background";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useMe } from "@/hooks/use-me";
import { approvedLoginRole } from "@/lib/login-role";
import { pageHead } from "@/lib/page-head";
import { supabase } from "@/integrations/supabase/client";
import logo from "@/assets/edunexus-logo.png";
import { FACULTY_MODULES } from "@/lib/faculty-modules";
import { Suspense, useEffect, useState } from "react";
import { FacultyAttendance } from "@/components/faculty-attendance";
import { FacultyModuleEmblem } from "@/components/faculty-module-emblem";
import { NoticeBoard } from "@/components/notices";

export const Route = createFileRoute("/_authenticated/faculty")({
  head: () => pageHead("Faculty workspace", "EduNexus faculty workspace for teaching schedules, classes, attendance and assignment reviews."),
  component: FacultyWorkspace,
});

const sections = [
  { key: "overview", label: "Overview", icon: BookOpen },
  { key: "classes", label: "My classes", icon: Users },
  { key: "schedule", label: "Teaching schedule", icon: CalendarDays },
  { key: "attendance", label: "Class attendance", icon: ClipboardCheck },
  { key: "reviews", label: "Assignment reviews", icon: Library },
  { key: "profile", label: "Faculty profile", icon: UserRound },
] as const;

export function FacultyWorkspace() {
  const me = useMe();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  if (me.loading) return <div className="flex min-h-screen items-center justify-center bg-background text-muted-foreground">Opening faculty workspace…</div>;
  const role = approvedLoginRole(me.roles);
  if (role === "admin") return <Navigate to="/admin" replace />;
  if (role !== "faculty") return <Navigate to={role === "student" ? "/dashboard" : "/auth"} replace />;
  const name = me.profile?.full_name || "Faculty member";
  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }
  return <div className="faculty-workspace relative min-h-screen overflow-x-clip">
    <CampusBackground />
    <div className="relative z-10">
      <header className="border-b border-border bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5 md:px-8">
          <Link to="/" className="flex items-center gap-3"><img src={logo} width={42} height={42} alt="EduNexus" /><div><p className="font-display text-xl font-semibold">EduNexus</p><p className="text-xs font-semibold text-primary">FACULTY WORKSPACE</p></div></Link>
          <div className="flex items-center gap-4"><span className="hidden text-sm font-semibold sm:block">{name}</span><ThemeToggle /><Button variant="outline" onClick={signOut}><LogOut className="h-4 w-4" /> Sign out</Button></div>
        </div>
      </header>
      <Tabs defaultValue="overview" className="mx-auto max-w-7xl px-5 pb-16 md:px-8">
        <div className="overflow-x-auto border-b border-border py-4"><TabsList aria-label="Faculty sections" className="h-auto min-w-max justify-start gap-1 bg-transparent p-0">{sections.map(section => <TabsTrigger key={section.key} value={section.key} className="gap-2 py-3 data-[state=active]:bg-primary/10 data-[state=active]:text-primary data-[state=active]:shadow-none"><section.icon className="h-4 w-4" />{section.label}</TabsTrigger>)}</TabsList></div>
        <TabsContent value="overview" className="animate-fade-up space-y-8 pt-8">
          <div className="flex flex-wrap items-stretch gap-4"><section className="liquid-glass max-w-xl rounded-[1.75rem] px-6 py-5">
            <div><p className="text-xs font-semibold text-primary">TEACHING & MENTORING</p><h1 className="mt-2 font-display text-2xl font-semibold md:text-3xl">Welcome, <span className="faculty-name-shine">{name}</span></h1><p className="mt-2 text-sm text-muted-foreground">{me.profile?.department || "Faculty"} · Teaching workspace</p></div>
          </section>
            <FacultyClock />
            <section className="liquid-glass flex flex-col justify-center rounded-[1.75rem] px-5 py-4">
              <p className="text-xs font-semibold text-primary">QUICK ACTIONS</p>
              <TabsList className="mt-3 h-auto flex-wrap justify-start gap-2 bg-transparent p-0">
                <TabsTrigger value="attendance" className="quick-chip gap-2"><ClipboardCheck className="h-4 w-4" />Take attendance</TabsTrigger>
                <TabsTrigger value="schedule" className="quick-chip gap-2"><CalendarDays className="h-4 w-4" />Schedule</TabsTrigger>
                <TabsTrigger value="reviews" className="quick-chip gap-2"><Library className="h-4 w-4" />Reviews</TabsTrigger>
              </TabsList>
            </section>
          </div>
          <section>
            <h2 className="mb-5 font-display text-2xl font-semibold">Faculty modules</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FACULTY_MODULES.map((module, index) => <Link key={module.slug} to="/faculty/modules/$slug" params={{ slug: module.slug }} style={{ animationDelay: `${index * 90}ms` }} className={`module-card module-card-hover faculty-module-card group relative flex min-h-44 flex-col justify-between gap-5 overflow-hidden rounded-2xl p-5 ${index === 0 ? "faculty-module-featured" : ""}`}>
                <span aria-hidden="true" className="pointer-events-none absolute -bottom-6 -right-2 font-display text-8xl font-bold text-primary/[0.06] transition-all duration-500 group-hover:text-primary/[0.12] group-focus-visible:text-primary/[0.12] motion-safe:group-hover:-translate-y-2 motion-safe:group-focus-visible:-translate-y-2 motion-reduce:transition-none">{String(index + 1).padStart(2, "0")}</span>
                <FacultyModuleEmblem slug={module.slug} icon={module.icon} />
                <div className="relative min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-3"><h3 className="font-display text-lg font-semibold">{module.title}</h3><ArrowRight className="h-4 w-4 shrink-0 text-primary transition-transform motion-safe:group-hover:translate-x-1" /></div>
                  <p className="mt-1 text-sm text-muted-foreground">{module.description}</p>
                </div>
              </Link>)}
            </div>
          </section>
          <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
            <section className="apple-glass rounded-3xl p-6"><div className="mb-5 flex items-center justify-between gap-3"><h2 className="font-display text-xl font-semibold">Teaching today</h2><TabsList className="h-auto bg-transparent p-0"><TabsTrigger value="schedule" className="gap-2 text-primary">Schedule <ArrowRight className="h-4 w-4" /></TabsTrigger></TabsList></div><EmptySection icon={CalendarDays} title="No lectures scheduled" detail="Your teaching schedule has not been assigned yet." /></section>
            <section className="apple-glass rounded-3xl p-6"><h2 className="mb-5 font-display text-xl font-semibold">Review queue</h2><EmptySection icon={ClipboardCheck} title="No submissions to review" detail="No assignment submissions are available." /></section>
          </div>
          <section className="apple-glass rounded-3xl p-6"><div className="mb-4 flex items-center gap-3"><Bell className="h-5 w-5 text-primary" /><h2 className="font-display text-xl font-semibold">Faculty notices</h2></div>{me.user && <NoticeBoard userId={me.user.id} />}</section>
        </TabsContent>
        <TabsContent value="classes" className="pt-8"><SectionTitle title="My classes" /><EmptySection icon={Users} title="No classes assigned" detail="Your assigned classes will be listed here." /></TabsContent>
        <TabsContent value="schedule" className="pt-8"><SectionTitle title="Teaching schedule" /><EmptySection icon={CalendarDays} title="No teaching schedule" detail="No lectures or practical sessions have been assigned." /></TabsContent>
        <TabsContent value="attendance" className="pt-8">{me.user && <Suspense fallback={<p className="py-8 text-muted-foreground">Opening class register…</p>}><FacultyAttendance facultyId={me.user.id} facultyName={name} /></Suspense>}</TabsContent>
        <TabsContent value="reviews" className="pt-8"><SectionTitle title="Assignment reviews" /><EmptySection icon={Library} title="No submissions to review" detail="No student assignment submissions are available." /></TabsContent>
        <TabsContent value="profile" className="pt-8"><SectionTitle title="Faculty profile" /><dl className="grid max-w-3xl gap-x-10 sm:grid-cols-2">{[{ label: "Full name", value: name }, { label: "Email", value: me.user?.email }, { label: "Department", value: me.profile?.department }, { label: "Program", value: me.profile?.program }].map(field => <div key={field.label} className="border-b border-border py-5"><dt className="text-xs text-muted-foreground">{field.label}</dt><dd className="mt-2 break-words text-sm font-semibold">{field.value || "Not provided"}</dd></div>)}</dl></TabsContent>
      </Tabs>
    </div>
  </div>;
}
function SectionTitle({ title }: { title: string }) { return <h1 className="mb-7 font-display text-3xl font-semibold">{title}</h1>; }
function EmptySection({ icon: Icon, title, detail }: { icon: typeof BookOpen; title: string; detail: string }) {
  return <div className="flex min-h-52 flex-col items-center justify-center border-y border-dashed border-border py-8 text-center"><Icon className="mb-4 h-8 w-8 text-primary/60" /><h3 className="text-sm font-semibold">{title}</h3><p className="mt-2 max-w-sm text-sm text-muted-foreground">{detail}</p></div>;
}
function FacultyClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); const id = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(id); }, []);
  const hour = now?.getHours() ?? 9;
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  return <section className="liquid-glass flex min-w-52 flex-col justify-center rounded-[1.75rem] px-5 py-4">
    <p className="text-xs font-semibold text-primary">{greeting.toUpperCase()}</p>
    <p className="mt-1 font-display text-3xl font-semibold tabular-nums">{now ? now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "--:--"}</p>
    <p className="text-sm text-muted-foreground">{now ? now.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" }) : "\u00a0"}</p>
  </section>;
}
