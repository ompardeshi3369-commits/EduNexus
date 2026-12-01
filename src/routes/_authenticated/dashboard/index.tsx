import { Link, createFileRoute } from "@tanstack/react-router";
import type { LinkProps } from "@tanstack/react-router";
import { LetterRoll } from "@/components/letter-roll";
import {
  ArrowRight,
  Bell,
  CalendarClock,
  ClipboardList,
  Clock,
  Lock,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { useMe, primaryRole } from "@/hooks/use-me";
import { CAMPUS_MODULES } from "@/lib/modules";
import { Reveal } from "@/hooks/use-reveal";
import { pageHead } from "@/lib/page-head";
import { FacultyModuleEmblem } from "@/components/faculty-module-emblem";
import { DAYS, DEFAULT_DIVISION, DIVISIONS, asDivision, classesForDay, timetableDayIndex } from "@/lib/timetable";
import { AnimatedCounter } from "@/components/animated-counter";
import { useMyAttendance } from "@/hooks/use-my-attendance";
import { useNotices } from "@/components/notices";
import { AlertTriangle } from "lucide-react";
import { MCA_ATTENDANCE_SUBJECTS } from "@/lib/attendance-subjects";
import { summarize } from "@/lib/student-attendance";

export const Route = createFileRoute("/_authenticated/dashboard/")({
  head: () => pageHead("Dashboard", "Your EduNexus campus modules, class schedule and academic overview."),
  component: DashboardHome,
});

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

function DashboardHome() {
  const now = new Date();
  const dayIndex = timetableDayIndex(now);
  const dayName = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"][dayIndex] ?? DAYS[0];
  const me = useMe();
  const division = asDivision(me.profile?.division) ?? DEFAULT_DIVISION;
  const TODAY_CLASSES = classesForDay(dayIndex, division);
  const role = primaryRole(me.roles);
  const attendance = useMyAttendance(me.user?.id, me.profile?.roll_no);
  const att = attendance.data?.summary;

  const notices = useNotices();
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString();
  const recentNotices = (notices.data ?? []).filter((n) => n.created_at >= weekAgo).length;
  const lowSubjects = summarize(attendance.data?.records ?? [], MCA_ATTENDANCE_SUBJECTS).subjects.filter((sub) => sub.held > 0 && !sub.meets);

  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const activeOrNext = TODAY_CLASSES.find((cls) => toMinutes(cls.time) + 60 > nowMinutes);
  const isOngoing = activeOrNext ? toMinutes(activeOrNext.time) <= nowMinutes : false;

  const statsShown: { label: string; value: string; sub: string; icon: typeof UserCheck; to?: LinkProps["to"] }[] = [
    {
      label: "Attendance",
      value: !me.profile?.roll_no || !att?.held ? "—" : `${att.percent}%`,
      sub: !me.profile?.roll_no
        ? "Add your roll no. in Profile"
        : !att?.held
          ? attendance.isLoading
            ? "Loading…"
            : "No lectures recorded yet"
          : `${att.attended} of ${att.held} ${att.held === 1 ? "lecture" : "lectures"}`,
      icon: UserCheck,
      to: "/dashboard/modules/attendance",
    },
    {
      label: "Pending work",
      value: "3",
      sub: "Assignments to submit",
      icon: ClipboardList,
      to: "/dashboard/modules/assignment",
    },
    {
      label: "Class room",
      value: DIVISIONS[division].room,
      sub: `MCA-I · Division ${division}`,
      icon: CalendarClock,
      to: "/dashboard/modules/my-time-table",
    },
    {
      label: "New notices",
      value: String(recentNotices),
      sub: "In the last 7 days",
      icon: Bell,
    },
  ];

  const name = me.profile?.full_name?.split(" ")[0] ?? "there";
  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className="space-y-8">
      {/* Liquid-Glass Hero Banner with Live Schedule Spotlight */}
      <div className="liquid-glass animate-fade-up relative overflow-hidden rounded-3xl p-6 md:p-8">
        <div aria-hidden className="orb orb-violet absolute -right-16 -top-24 h-56 w-56 opacity-40 animate-orb-drift" />
        <div aria-hidden className="orb orb-magenta absolute -bottom-20 left-1/4 h-36 w-36 opacity-30" />

        <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-[10px] font-bold tracking-[0.22em] text-primary">
              <Sparkles className="h-3 w-3" />
              {greeting.toUpperCase()}
            </div>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight md:text-4xl">
              {name}, <LetterRoll phrases={["your campus at a glance", "your classes for today", "your goals in focus", "your progress, all here"]} />
            </h2>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">
              Everything for your MCA journey — classes, attendance, assignments and exams, all in one nexus.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link to="/dashboard/modules/attendance" className="quick-chip inline-flex items-center gap-1.5">
                <UserCheck className="h-3.5 w-3.5 text-primary" /> Attendance
              </Link>
              <Link to="/dashboard/modules/my-time-table" className="quick-chip inline-flex items-center gap-1.5">
                <CalendarClock className="h-3.5 w-3.5 text-primary" /> Timetable
              </Link>
              <Link to="/dashboard/modules/resource-sharing" className="quick-chip inline-flex items-center gap-1.5">
                <ClipboardList className="h-3.5 w-3.5 text-primary" /> Study Notes
              </Link>
            </div>
          </div>

          <Link
            to="/dashboard/modules/my-time-table"
            className="group rounded-2xl border border-border/70 bg-background/55 p-4 backdrop-blur-md transition-all duration-200 hover:border-primary/45 hover:bg-background/80 hover:shadow-md"
          >
            <div className="flex items-center justify-between text-[10px] font-bold tracking-[0.2em] uppercase">
              <span className="inline-flex items-center gap-1.5 text-primary">
                <span className={`h-2 w-2 rounded-full ${isOngoing ? "bg-emerald-500 animate-pulse" : "bg-primary"}`} />
                {activeOrNext ? (isOngoing ? "In session now" : `Up next · ${activeOrNext.time}`) : `${dayName} · Wrapped up`}
              </span>
              <span className="inline-flex items-center gap-1 text-muted-foreground transition group-hover:text-primary">
                Schedule <ArrowRight className="h-3 w-3" />
              </span>
            </div>
            {activeOrNext ? (
              <div className="mt-3">
                <p className="text-base font-semibold text-foreground">{activeOrNext.subject}</p>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1 font-medium text-foreground/80">
                    <Clock className="h-3.5 w-3.5 text-primary" /> {activeOrNext.time}
                  </span>
                  <span>·</span>
                  <span>Room {activeOrNext.room}</span>
                  <span>·</span>
                  <span className="truncate">{activeOrNext.faculty}</span>
                </p>
              </div>
            ) : (
              <div className="mt-3">
                <p className="text-base font-semibold text-foreground">All scheduled lectures finished</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {TODAY_CLASSES.length} {TODAY_CLASSES.length === 1 ? "session" : "sessions"} scheduled for Division {division}
                </p>
              </div>
            )}
          </Link>
        </div>
      </div>

      {lowSubjects.length > 0 && (
        <section role="alert" className="animate-fade-up rounded-3xl border border-destructive/40 bg-destructive/10 p-5">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-destructive">
            <AlertTriangle className="h-5 w-5" /> Attendance alert
          </h2>
          <ul className="mt-2 space-y-1 text-sm">
            {lowSubjects.map((sub) => (
              <li key={sub.subject}>
                <span className="font-semibold">{sub.subject}</span> is at {sub.percent}% —{" "}
                {sub.needed === null
                  ? "75% can no longer be reached"
                  : `attend the next ${sub.needed} ${sub.needed === 1 ? "lecture" : "lectures"} to reach 75%`}
                .
              </li>
            ))}
          </ul>
          <Link to="/dashboard/modules/attendance" className="mt-3 inline-block text-xs font-semibold text-destructive hover:underline">
            View attendance →
          </Link>
        </section>
      )}

      {/* Quick stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {statsShown.map((stat, i) => {
          const cardBody = (
            <>
              <div className="flex items-center justify-between">
                <span className="icon-tile flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105">
                  <stat.icon className="h-5 w-5" />
                </span>
                {stat.to && <ArrowRight className="h-4 w-4 text-muted-foreground/50 transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-primary" />}
              </div>
              <p className="mt-4 font-display text-2xl font-semibold leading-none">
                {stat.label === "Class room" || stat.value === "—" ? stat.value : <AnimatedCounter value={stat.value} />}
              </p>
              <p className="mt-1 text-sm font-semibold">{stat.label}</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">{stat.sub}</p>
            </>
          );
          return stat.to ? (
            <Link
              key={stat.label}
              to={stat.to}
              className="glass animate-fade-up group block rounded-2xl p-5 transition-all duration-200 hover:-translate-y-1 hover:border-primary/45 hover:bg-glass-strong hover:shadow-md"
              style={{ animationDelay: `${i * 90}ms` }}
            >
              {cardBody}
            </Link>
          ) : (
            <div
              key={stat.label}
              className="glass animate-fade-up rounded-2xl p-5 transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 hover:bg-glass-strong"
              style={{ animationDelay: `${i * 90}ms` }}
            >
              {cardBody}
            </div>
          );
        })}
      </div>

      {/* Today's classes */}
      <Reveal>
        <section>
          <div className="mb-4 flex items-end justify-between">
            <div>
              <p className="text-xs font-semibold tracking-[0.3em] text-lavender">{dayName} ROUTINE</p>
              <h2 className="mt-1 font-display text-xl font-semibold">Today's classes</h2>
            </div>
            <Link to="/dashboard/modules/my-time-table" className="text-xs font-semibold text-primary hover:underline">
              Full timetable →
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {TODAY_CLASSES.map((cls, i) => (
              <div
                key={`${cls.time}-${i}`}
                className="glass animate-fade-up rounded-2xl p-4 transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 hover:bg-glass-strong"
                style={{ animationDelay: `${i * 80}ms` }}
              >
                <div className="flex items-center justify-between">
                  <span className={`${cls.grad} flex h-9 items-center rounded-lg px-2.5 text-xs font-bold`}>{cls.time}</span>
                  <span className="rounded-full border border-border px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                    {cls.room}
                  </span>
                </div>
                <p className="mt-3 text-sm font-semibold leading-snug">{cls.subject}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{cls.faculty}</p>
              </div>
            ))}
          </div>
        </section>
      </Reveal>

      {/* Module grid */}
      <Reveal delay={80}>
        <section>
          <div className="mb-4">
            <p className="text-xs font-semibold tracking-[0.3em] text-lavender">CAMPUS MODULES</p>
            <h2 className="mt-1 font-display text-xl font-semibold">All modules</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {CAMPUS_MODULES.map((mod, modIndex) => {
              const live = mod.status === "live";
              const inner = (
                <>
                  <div className="flex items-start justify-between">
                    <FacultyModuleEmblem slug={mod.slug} icon={mod.icon} tone={(modIndex % 6) + 1} />
                    {!live && (
                      <span className="flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[10px] font-semibold tracking-wider text-muted-foreground">
                        <Lock className="h-3 w-3" /> SOON
                      </span>
                    )}
                  </div>
                  <h3 className="mt-4 font-semibold">{mod.title}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">{mod.sub}</p>
                  {live && (
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                      Open module <ArrowRight className="h-3 w-3" />
                    </span>
                  )}
                </>
              );
              return live && mod.destination ? (
                <Link key={mod.slug} to={mod.destination} className="module-card module-card-hover group block rounded-2xl p-5">
                  {inner}
                </Link>
              ) : (
                <div key={mod.slug} className="module-card rounded-2xl p-5 opacity-80">
                  {inner}
                </div>
              );
            })}
          </div>
        </section>
      </Reveal>

      <p className="text-center text-[11px] text-muted-foreground">
        Signed in as {role.charAt(0).toUpperCase() + role.slice(1)} · more modules unlock as the build progresses
      </p>
    </div>
  );
}
