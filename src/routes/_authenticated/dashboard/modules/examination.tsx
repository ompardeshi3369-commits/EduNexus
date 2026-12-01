import { GraduationCap, CalendarRange, PenLine } from "lucide-react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/hooks/use-me";
import { marksTotals, type MarkRow } from "@/lib/marks";
import { ModulePage } from "@/components/module-page";
import { Reveal } from "@/hooks/use-reveal";
import { SectionLinks } from "@/components/section-links";
import { getModule } from "@/lib/modules";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_authenticated/dashboard/modules/examination")({
  head: () => pageHead("Examination", "Review EduNexus internal marks and upcoming examination schedules."),
  component: ExaminationPage,
});

const UPCOMING = [
  { title: "Internal Assessment II", subject: "All subjects", date: "20–24 Nov 2026", hall: "Regular classrooms" },
  { title: "Practical Examination", subject: "DBMS · OS · WT", date: "01–03 Dec 2026", hall: "CS Labs" },
  { title: "End Semester Examination", subject: "Theory papers", date: "15 Dec 2026", hall: "Main Exam Block" },
];

function ExaminationPage() {
  const me = useMe();
  const roll = me.profile?.roll_no;
  const q = useQuery({ queryKey: ["my-marks", me.user?.id, roll], enabled: !!roll, queryFn: async () => {
    const { data, error } = await supabase.from("test_marks").select("subject, test_name, max_marks, marks, faculty_name").order("subject");
    if (error) throw new Error("Could not load marks."); return (data ?? []) as MarkRow[];
  } });
  const rows = (q.data ?? []).filter(r => r.marks !== null);
  const t = marksTotals(rows);
  const tests = [...new Set(rows.map(r => r.test_name))];

  return (
    <ModulePage title="Examination" subtitle="Internal marks, schedules and hall details" icon={GraduationCap}>
      <SectionLinks links={getModule("examination")?.links ?? []} />
      <Reveal>
        <div className="glass-strong relative overflow-hidden rounded-3xl p-6 md:p-7">
          <div aria-hidden className="orb orb-magenta absolute -right-14 -top-20 h-44 w-44 opacity-40 animate-orb-drift" />
          {!roll ? <p className="relative text-sm text-muted-foreground">Add your official roll number in <Link to="/dashboard/profile" className="font-semibold text-primary">your profile</Link> to see marks entered by your faculty.</p>
          : q.isLoading ? <p className="relative text-sm text-muted-foreground">Loading marks…</p>
          : q.isError ? <p className="relative text-sm text-destructive">Could not load your marks.</p>
          : !rows.length ? <p className="relative text-sm text-muted-foreground">No internal marks published yet. They appear here as soon as your teachers enter them.</p>
          : <div className="relative flex flex-wrap items-center gap-8">
            <div className="animate-pop-in"><p className="font-display text-5xl font-semibold text-headline-gradient">{t.scored}<span className="text-2xl text-muted-foreground"> / {t.max}</span></p><p className="mt-1 text-xs font-semibold tracking-[0.2em] text-muted-foreground">INTERNAL MARKS · {t.percent}%</p></div>
            <p className="text-sm text-muted-foreground">{t.count} {t.count === 1 ? "test" : "tests"} marked · {tests.join(", ")}</p>
          </div>}
        </div>
      </Reveal>

      <div className="grid gap-3 md:grid-cols-2">
        {rows.map((r, i) => {
          const p = Math.round((Number(r.marks) / Number(r.max_marks)) * 100);
          return (
            <Reveal key={`${r.subject}-${r.test_name}-${i}`} delay={i * 60}>
              <div className="glass animate-fade-up rounded-2xl p-5">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                  <div className="min-w-0"><p className="text-sm font-semibold">{r.subject}</p><p className="text-[11px] text-muted-foreground">{r.test_name}{r.faculty_name ? ` · ${r.faculty_name}` : ""}</p></div>
                  <p className="font-display text-lg font-semibold">{Number(r.marks)}<span className="text-xs text-muted-foreground"> / {Number(r.max_marks)}</span></p>
                </div>
                <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-muted"><div className="animate-grow-width h-full rounded-full bg-linear-to-r from-primary to-primary-glow" style={{ width: `${p}%` }} /></div>
              </div>
            </Reveal>
          );
        })}
      </div>

      {/* Upcoming exams */}
      <Reveal delay={80}>
        <section>
          <div className="mb-4 flex items-center gap-2">
            <CalendarRange className="h-4 w-4 text-primary" />
            <h2 className="font-display text-xl font-semibold">Upcoming exams</h2>
          </div>
          <div className="space-y-3">
            {UPCOMING.map((exam, i) => (
              <div
                key={exam.title}
                className="glass animate-fade-up flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-glass-strong"
                style={{ animationDelay: `${i * 80}ms` }}
              >
                <div className="flex items-center gap-4">
                  <span className="icon-tile flex h-11 w-11 items-center justify-center rounded-xl">
                    <PenLine className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold">{exam.title}</p>
                    <p className="text-[11px] text-muted-foreground">{exam.subject} · {exam.hall}</p>
                  </div>
                </div>
                <span className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-[11px] font-bold text-primary">
                  {exam.date}
                </span>
              </div>
            ))}
          </div>
        </section>
      </Reveal>
    </ModulePage>
  );
}
