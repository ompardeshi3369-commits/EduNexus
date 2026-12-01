import { useState } from "react";
import { useMe } from "@/hooks/use-me";
import { ClipboardList, CalendarClock, CheckCircle2, FileUp } from "lucide-react";
import { createFileRoute } from "@tanstack/react-router";
import { ModulePage } from "@/components/module-page";
import { Reveal } from "@/hooks/use-reveal";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_authenticated/dashboard/modules/assignment")({
  head: () => pageHead("Assignments", "Review EduNexus assignments, submission deadlines and feedback."),
  component: AssignmentPage,
});

type Status = "pending" | "submitted" | "graded";

const STATUS_STYLE: Record<Status, { label: string; classes: string }> = {
  pending: { label: "PENDING", classes: "border-destructive/30 bg-destructive/10 text-destructive" },
  submitted: { label: "SUBMITTED", classes: "border-primary/30 bg-primary/10 text-primary" },
  graded: { label: "GRADED", classes: "border-chart-2/30 bg-chart-2/10 text-chart-2" },
};

const ASSIGNMENTS: {
  title: string; subject: string; code: string; due: string; status: Status; grad: string; note: string;
}[] = [
  { title: "ER Diagram & Normalization Report", subject: "Database Management", code: "CS-101", due: "18 Nov 2026", status: "pending", grad: "grad-1", note: "Submit as PDF · max 12 pages" },
  { title: "CPU Scheduling Simulator", subject: "Operating Systems", code: "CS-204", due: "22 Nov 2026", status: "pending", grad: "grad-5", note: "C / C++ · zip the source" },
  { title: "Linked List Problem Set", subject: "Data Structures", code: "CS-102", due: "15 Nov 2026", status: "graded", grad: "grad-2", note: "Scored 27 / 30 · feedback shared" },
  { title: "SRS Document — Library System", subject: "Software Engineering", code: "CS-203", due: "12 Nov 2026", status: "submitted", grad: "grad-3", note: "Awaiting review by Dr. Bhatt" },
  { title: "Responsive Portfolio Website", subject: "Web Technologies", code: "CS-201", due: "25 Nov 2026", status: "pending", grad: "grad-4", note: "Deploy + share repository link" },
];

function AssignmentPage() {
  const pending = ASSIGNMENTS.filter((a) => a.status === "pending").length;

  return (
    <ModulePage
      title="Assignments"
      subtitle="Submit, track deadlines and collect feedback"
      icon={ClipboardList}
    >
      <AssignmentFilter />
      <Reveal>
        <div className="glass-strong flex flex-wrap items-center gap-6 rounded-3xl p-6">
          <div className="animate-pop-in">
            <p className="font-display text-4xl font-semibold text-primary">{pending}</p>
            <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground">PENDING SUBMISSIONS</p>
          </div>
          <div className="h-10 w-px bg-border" />
          <p className="text-sm text-muted-foreground">
            {pending > 0
              ? "Earliest deadline: 18 Nov — start with the Database report."
              : "You're all caught up — nice work!"}
          </p>
        </div>
      </Reveal>

      <div className="grid gap-4 lg:grid-cols-2">
        {ASSIGNMENTS.map((a, i) => {
          const st = STATUS_STYLE[a.status];
          return (
            <Reveal key={a.title} delay={i * 70}>
              <div className="glass animate-fade-up rounded-2xl p-5 transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 hover:bg-glass-strong">
                <div className="flex items-start justify-between gap-3">
                  <span className={`${a.grad} flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[10px] font-bold`}>
                    {a.code}
                  </span>
                  <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold tracking-wider ${st.classes}`}>
                    {st.label}
                  </span>
                </div>
                <h3 className="mt-3 text-sm font-semibold leading-snug">{a.title}</h3>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{a.subject}</p>
                <p className="mt-2 text-[11px] text-muted-foreground">{a.note}</p>
                <div className="mt-4 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
                    <CalendarClock className="h-3.5 w-3.5 text-primary" />
                    Due {a.due}
                  </span>
                  {a.status === "pending" && (
                    <button
                      type="button"
                      className="flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground transition hover:brightness-110"
                    >
                      <FileUp className="h-3.5 w-3.5" /> Submit
                    </button>
                  )}
                  {a.status === "submitted" && (
                    <span className="flex items-center gap-1.5 text-[11px] font-semibold text-primary">
                      <CheckCircle2 className="h-3.5 w-3.5" /> In review
                    </span>
                  )}
                </div>
              </div>
            </Reveal>
          );
        })}
      </div>
    </ModulePage>
  );
}

function AssignmentFilter() {
  const me = useMe();
  const [year, setYear] = useState("2026-27");
  const [sem, setSem] = useState("1");
  return (
    <div className="glass-strong space-y-4 rounded-3xl p-5">
      <div className="flex flex-wrap items-end gap-4">
        <label className="block min-w-40 flex-1">
          <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">Academic year</span>
          <select value={year} onChange={(e) => setYear(e.target.value)} className="auth-input">
            {["2026-27", "2025-26", "2024-25"].map((y) => <option key={y}>{y}</option>)}
          </select>
        </label>
        <label className="block min-w-40 flex-1">
          <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">Semester</span>
          <select value={sem} onChange={(e) => setSem(e.target.value)} className="auth-input">
            {["1", "2", "3", "4"].map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <button type="button" className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:brightness-110">
          Proceed
        </button>
      </div>
      <div className="grid gap-2 border-t border-border pt-4 text-sm sm:grid-cols-3">
        <p><span className="text-muted-foreground">Branch: </span><span className="font-semibold text-primary">{me.profile?.program || "—"}</span></p>
        <p><span className="text-muted-foreground">Year: </span><span className="font-semibold text-primary">FY</span></p>
        <p><span className="text-muted-foreground">Division: </span><span className="font-semibold text-primary">—</span></p>
      </div>
    </div>
  );
}
