import { UserCheck, TrendingUp, AlertTriangle, CalendarCheck, CheckCircle2, XCircle, IdCard } from "lucide-react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ModulePage } from "@/components/module-page";
import { Reveal } from "@/hooks/use-reveal";
import { pageHead } from "@/lib/page-head";
import { AnimatedCounter } from "@/components/animated-counter";
import { useMe } from "@/hooks/use-me";
import { useMyAttendance } from "@/hooks/use-my-attendance";
import { ATTENDANCE_REQUIREMENT as REQ, summarize } from "@/lib/student-attendance";
import { canonicalAttendanceSubject, MCA_ATTENDANCE_SUBJECTS } from "@/lib/attendance-subjects";

export const Route = createFileRoute("/_authenticated/dashboard/modules/attendance")({
  head: () => pageHead("Attendance", "Review subject-wise attendance and attendance requirements in EduNexus."),
  component: AttendancePage,
});

const GRADS = ["grad-1", "grad-5", "grad-2", "grad-3", "grad-4", "grad-6"];
const initials = (s: string) => s.split(/\s+/).filter(Boolean).slice(0, 3).map(w => w[0]).join("").toUpperCase() || "—";
const fmtDate = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
const lectureWord = (n: number) => (n === 1 ? "lecture" : "lectures");

function AttendancePage() {
  const me = useMe();
  const roll = me.profile?.roll_no;
  const q = useMyAttendance(me.user?.id, roll);
  const s = summarize(q.data?.records ?? [], MCA_ATTENDANCE_SUBJECTS);

  return (
    <ModulePage title="Attendance" subtitle={`Recorded by your faculty · ${REQ}% requirement`} icon={UserCheck}>
      {!me.loading && !roll ? (
        <div className="glass-strong rounded-3xl p-8 text-center">
          <IdCard className="mx-auto h-10 w-10 text-primary" />
          <h2 className="mt-3 font-display text-xl font-semibold">Link your roll number</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">Add your official roll number (for example MC2628045) in your profile. Attendance your teachers mark against it will appear here automatically.</p>
          <Link to="/dashboard/profile" className="mt-5 inline-flex rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground">Open profile</Link>
        </div>
      ) : q.isLoading || me.loading ? (
        <div className="glass h-40 animate-pulse rounded-3xl" />
      ) : q.isError ? (
        <p role="alert" className="glass rounded-2xl p-6 text-sm text-destructive">Could not load your attendance. Please refresh the page.</p>
      ) : (
        <>
          <Reveal>
            <div className="glass-strong relative overflow-hidden rounded-3xl p-6 md:p-7">
              <div aria-hidden className="orb orb-violet absolute -right-14 -top-20 h-44 w-44 opacity-40 animate-orb-drift" />
              <div className="relative flex flex-wrap items-center gap-8">
                <div className="animate-pop-in">
                  <p className="font-display text-6xl font-semibold text-headline-gradient"><AnimatedCounter value={s.held ? `${s.percent}%` : "—"} /></p>
                  <p className="mt-1 text-xs font-semibold tracking-[0.2em] text-muted-foreground">OVERALL ATTENDANCE</p>
                </div>
                <div className={`flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold ${!s.held || s.meets ? "border-primary/30 bg-primary/10 text-primary" : "border-destructive/30 bg-destructive/10 text-destructive"}`}>
                  {s.meets ? <TrendingUp className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                  {!s.held ? "No lectures recorded yet" : s.meets ? `Meets the ${REQ}% requirement` : `Below ${REQ}% · attend next ${s.needed} ${lectureWord(s.needed ?? 0)}`}
                </div>
                <div className="text-sm text-muted-foreground">
                  <p>{s.attended} of {s.held} {lectureWord(s.held)} attended</p>
                  <p>Present on {s.presentDays} of {s.days} college days · Roll {roll}</p>
                </div>
              </div>
            </div>
          </Reveal>

          <div className="space-y-3">
            {s.subjects.map((subj, i) => (
              <Reveal key={`${subj.subject}-${subj.faculty}`} delay={i * 70}>
                <div className="glass animate-fade-up rounded-2xl p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-glass-strong">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className={`${GRADS[i % GRADS.length]} flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[11px] font-bold`}>{initials(subj.subject)}</span>
                      <div className="min-w-0">
                        <p className="break-words text-sm font-semibold">{subj.subject}</p>
                        <p className="text-[11px] text-muted-foreground">{subj.attended} / {subj.held} {lectureWord(subj.held)}{subj.faculty ? ` · ${subj.faculty}` : ""}</p>
                      </div>
                    </div>
                    <span className={`font-display text-xl font-semibold ${!subj.held ? "text-muted-foreground" : subj.meets ? "text-primary" : "text-destructive"}`}>{subj.held ? `${subj.percent}%` : "—"}</span>
                  </div>
                  <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-muted">
                    <div className={`animate-grow-width h-full rounded-full ${subj.meets ? "bg-linear-to-r from-primary to-primary-glow" : "bg-destructive/70"}`} style={{ width: `${subj.percent}%`, animationDelay: `${i * 90}ms` }} />
                  </div>
                  <p className={`mt-2 text-[11px] font-semibold ${!subj.held || subj.meets ? "text-muted-foreground" : "text-destructive"}`}>
                    {!subj.held ? "No lectures recorded" : subj.meets ? (subj.canMiss > 0 ? `You can miss ${subj.canMiss} more and stay at ${REQ}%` : `Keep attending to stay above the requirement`)
                      : subj.needed === null ? `${REQ}% can no longer be reached` : `Attend the next ${subj.needed} ${lectureWord(subj.needed)} to reach ${REQ}%`}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal>
            <section className="glass rounded-3xl p-5 md:p-6">
              <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-semibold"><CalendarCheck className="h-5 w-5 text-primary" /> Lecture history</h2>
              <ul className="divide-y divide-border">
                {(q.data?.records ?? []).slice(0, 60).map(r => (
                  <li key={`${r.faculty_id}-${r.session_id}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-semibold">{canonicalAttendanceSubject(r.subject) || r.class_title}</p>
                      <p className="text-[11px] text-muted-foreground">{fmtDate(r.session_date)} · {r.slots.join(", ")}{r.faculty_name ? ` · ${r.faculty_name}` : ""}</p>
                    </div>
                    {r.present
                      ? <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-bold text-primary"><CheckCircle2 className="h-3.5 w-3.5" />Present</span>
                      : <span className="flex items-center gap-1 rounded-full bg-destructive/10 px-2.5 py-1 text-[11px] font-bold text-destructive"><XCircle className="h-3.5 w-3.5" />Absent</span>}
                  </li>
                ))}
              </ul>
            </section>
          </Reveal>
        </>
      )}
    </ModulePage>
  );
}
