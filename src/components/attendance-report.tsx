import { useQuery } from "@tanstack/react-query";
import { AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { ExportButtons } from "@/components/export-buttons";
import { studentsBelowRequirement } from "@/lib/attendance-report";
import { ATTENDANCE_REQUIREMENT } from "@/lib/student-attendance";
import { MCA_DIVISION_CLASSES } from "@/lib/mca-rosters";

const nameByRoll = new Map(MCA_DIVISION_CLASSES.flatMap(c => c.students.map(s => [s.rollNo, s.name] as const)));

export function AttendanceReport({ facultyId }: { facultyId: string }) {
  const q = useQuery({ queryKey: ["attendance-report", facultyId], queryFn: async () => {
    const { data, error } = await supabase.from("student_attendance_records").select("roll_no, class_title, present").eq("faculty_id", facultyId).limit(20000);
    if (error) throw new Error("Could not load attendance."); return data ?? [];
  } });
  if (q.isLoading) return <p className="text-muted-foreground">Building report…</p>;
  if (q.isError) return <p className="text-destructive">Could not load attendance records.</p>;
  const report = studentsBelowRequirement(q.data ?? []);
  if (!report.length) return <p className="apple-glass rounded-2xl p-6 text-sm text-muted-foreground">No saved attendance yet. Take attendance from TimeTable and the report will appear here.</p>;
  const build = (classes = report) => ({ title: `Students below ${ATTENDANCE_REQUIREMENT}% attendance`, subtitle: "From your saved lectures", tables: classes.map(c => ({ heading: c.classTitle, columns: ["Roll No", "Name", "Attended", "Held", "%", "Must attend next"], rows: c.rows.map(r => [r.rollNo, nameByRoll.get(r.rollNo) ?? "", r.attended, r.held, `${r.percent}%`, r.needed ?? "Not reachable"]) })) });
  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-muted-foreground">Based on lectures you saved · requirement {ATTENDANCE_REQUIREMENT}%</p><ExportButtons build={() => build()} /></div>
    {report.map(c => <section key={c.classTitle} className="apple-glass rounded-2xl p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h3 className="font-display text-lg font-semibold">{c.classTitle}</h3><div className="flex items-center gap-3"><span className={`rounded-full px-3 py-1 text-xs font-bold ${c.rows.length ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"}`}>{c.rows.length} of {c.total} below</span><ExportButtons build={() => build([c])} /></div></div>
      {!c.rows.length ? <p className="text-sm text-muted-foreground">Everyone meets the requirement.</p> :
        <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-border text-left text-xs text-muted-foreground"><th className="p-2">Roll No</th><th className="p-2">Name</th><th className="p-2">Attended</th><th className="p-2">%</th><th className="p-2">Must attend next</th></tr></thead>
          <tbody>{c.rows.map(r => <tr key={r.rollNo} className="border-b border-border/50 last:border-0"><td className="p-2 font-mono text-xs">{r.rollNo}</td><td className="p-2">{nameByRoll.get(r.rollNo) ?? "—"}</td><td className="p-2">{r.attended}/{r.held}</td><td className="p-2 font-semibold text-destructive"><AlertTriangle className="mr-1 inline h-3.5 w-3.5" />{r.percent}%</td><td className="p-2">{r.needed ?? "Not reachable"}</td></tr>)}</tbody></table></div>}
    </section>)}
  </div>;
}
