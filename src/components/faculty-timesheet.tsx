import { useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { CalendarClock, CheckCircle2, Circle, Copy, Download, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { ExportButtons } from "@/components/export-buttons";
import { resourcesQuery } from "@/components/resource-library";
import { courseLabel, sessionsConducted, todayISO } from "@/lib/course-plan";
import { academicsQuery } from "@/lib/course-plan-queries";
import { blankPlan, matchingPlanDates, parsePlanCsv, planDetailSchema, type PlanDetails, type TimesheetSession } from "@/lib/timesheet";

function academicYear(date: string) {
  const year = Number(date.slice(0, 4)) - (Number(date.slice(5, 7)) < 7 ? 1 : 0);
  return `${year}-${String(year + 1).slice(-2)}`;
}

export function FacultyTimesheet({ facultyId }: { facultyId: string }) {
  const { data } = useSuspenseQuery(academicsQuery(facultyId));
  const { data: resources } = useSuspenseQuery(resourcesQuery(facultyId));
  const client = useQueryClient();
  const [selected, setSelected] = useState(data.courses[0]?.id ?? "");
  const [year, setYear] = useState(academicYear(todayISO()));
  const [editing, setEditing] = useState<TimesheetSession | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<PlanDetails>(blankPlan);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [source, setSource] = useState("");
  const [start, setStart] = useState(todayISO());
  const [end, setEnd] = useState(todayISO());
  const input = useRef<HTMLInputElement>(null);
  const course = data.courses.find(c => c.id === selected) ?? data.courses[0];
  const plan = data.sessions.filter(s => s.course_id === course?.id && academicYear(s.plan_date) === year);
  const ownResources = resources.filter(r => r.faculty_id === facultyId);
  const years = Array.from(new Set([academicYear(todayISO()), ...data.sessions.map(s => academicYear(s.plan_date))])).sort().reverse();
  const refresh = () => client.invalidateQueries({ queryKey: ["faculty-academics", facultyId] });
  async function perform(action: () => PromiseLike<{ error: { message: string } | null }>, success: string) {
    setBusy(true); setError(""); setMessage("");
    try {
      const result = await action();
      if (result.error) throw new Error(result.error.message);
      await refresh(); setMessage(success); return true;
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save the plan."); return false; }
    finally { setBusy(false); }
  }
  async function save(event: React.FormEvent) {
    event.preventDefault(); if (!course) return;
    const checked = planDetailSchema.safeParse(form);
    if (!checked.success) { setError(checked.error.issues[0]?.message || "Check plan details."); return; }
    if (await perform(() => editing
      ? supabase.from("course_plan_sessions").update({ ...checked.data, updated_at: new Date().toISOString() }).eq("id", editing.id).eq("faculty_id", facultyId)
      : supabase.from("course_plan_sessions").insert({ ...checked.data, course_id: course.id, faculty_id: facultyId }), editing ? "Plan updated." : "Lecture added to your plan.")) {
      setYear(academicYear(form.plan_date)); setOpen(false);
    }
  }
  async function importCsv(file: File) {
    if (!course) return;
    setError("");
    try {
      const rows = parsePlanCsv(await file.text());
      await perform(() => supabase.from("course_plan_sessions").insert(rows.map(row => ({ ...row, faculty_id: facultyId, course_id: course.id }))), `${rows.length} planned lectures imported.`);
      const first = rows[0]; if (first) setYear(academicYear(first.plan_date));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not import this file."); }
    finally { if (input.current) input.current.value = ""; }
  }
  function downloadTemplate() {
    const blob = new Blob(['date,unit,topic,method,outcome,reading\n2026-11-30,Unit 1,Introduction,Discussion,CO1,Chapter 1\n'], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = "timesheet-plan-template.csv"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  async function copyPlan() {
    if (!course) return;
    const rows = data.sessions.filter(s => s.course_id === source && academicYear(s.plan_date) === year);
    if (!rows.length) { setError("The source course has no plan for this academic year."); return; }
    if (!window.confirm(`Add ${rows.length} pending lectures to this course? Existing lectures will remain.`)) return;
    await perform(() => supabase.from("course_plan_sessions").insert(rows.map(row => ({ ...planDetailSchema.parse(row), conducted: false, faculty_id: facultyId, course_id: course.id, taught_notes: "" }))), "Course plan copied as pending lectures.");
  }
  async function populateDates() {
    if (!course) return;
    try {
      const rows = plan.filter(s => !s.conducted);
      if (!rows.length) throw new Error("Add pending lecture topics first.");
      const dates = matchingPlanDates(course, start, end);
      if (dates.length < rows.length) throw new Error(`Found ${dates.length} matching periods for ${rows.length} pending lectures. Choose a longer date range.`);
      if (!window.confirm(`Move ${rows.length} pending lectures to matching timetable dates? Conducted lectures will stay unchanged.`)) return;
      await perform(() => supabase.from("course_plan_sessions").upsert(rows.map((row, index) => ({ ...row, plan_date: dates[index] ?? row.plan_date, updated_at: new Date().toISOString() }))), "Pending lecture dates updated from the timetable.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not populate dates."); }
  }
  if (!course) return <section className="py-12 text-center"><CalendarClock className="mx-auto h-10 w-10 text-primary" /><h2 className="mt-4 font-display text-xl font-semibold">Your teaching plan starts with a course</h2><Button className="mt-5" asChild><Link to="/faculty/modules/$slug" params={{ slug: "academics" }}>Open Academics</Link></Button></section>;

  return <div className="space-y-6">
    <div className="grid gap-4 border-b border-border pb-6 sm:grid-cols-[1fr_180px]">
      <label className="min-w-0 text-sm font-medium">Course<select className="auth-input mt-2" value={course.id} disabled={busy} onChange={e => setSelected(e.target.value)}>{data.courses.map(c => <option key={c.id} value={c.id}>{courseLabel(c)}</option>)}</select></label>
      <label className="text-sm font-medium">Academic year<select className="auth-input mt-2" value={year} onChange={e => setYear(e.target.value)}>{years.map(y => <option key={y}>{y}</option>)}</select></label>
      <div className="flex flex-wrap gap-5 text-sm sm:col-span-2"><span>MCA · {course.year || "—"} · Division {course.division || "—"}</span><span className="font-semibold text-primary">{sessionsConducted(course.id, plan)} conducted / {plan.length} planned lectures</span></div>
    </div>
    {message && <p role="status" className="text-sm text-primary">{message}</p>}{error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="flex flex-wrap items-end gap-3"><label className="min-w-48 flex-1 text-xs font-medium">Copy course plan<select className="auth-input mt-1" value={source} onChange={e => setSource(e.target.value)}><option value="">Select source course</option>{data.courses.filter(c => c.id !== course.id).map(c => <option key={c.id} value={c.id}>{courseLabel(c)}</option>)}</select></label><Button disabled={busy || !source} variant="outline" onClick={copyPlan}><Copy className="h-4 w-4" />Copy</Button><Button disabled={busy} variant="outline" onClick={() => input.current?.click()}><Upload className="h-4 w-4" />Import CSV</Button><Button variant="ghost" size="icon" aria-label="Download plan import template" title="Download plan import template" onClick={downloadTemplate}><Download /></Button><input ref={input} className="hidden" type="file" accept=".csv,text/csv" onChange={e => { const file = e.target.files?.[0]; if (file) void importCsv(file); }} /></div>
    <div className="flex flex-wrap items-end gap-3 border-b border-border pb-6"><label className="text-xs font-medium">Start date<input type="date" className="auth-input mt-1" value={start} onChange={e => setStart(e.target.value)} /></label><label className="text-xs font-medium">End date<input type="date" className="auth-input mt-1" value={end} onChange={e => setEnd(e.target.value)} /></label><Button variant="outline" disabled={busy} onClick={populateDates}><CalendarClock className="h-4 w-4" />Use timetable dates</Button></div>
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="font-display text-xl font-semibold">Plan details</h2><div className="flex flex-wrap gap-2"><ExportButtons disabled={!plan.length} build={() => ({ title: `Timesheet · ${courseLabel(course)} · ${year}`, tables: [{ heading: "Lecture plan", columns: ["#", "Date", "Unit", "Topic", "Method (CDM)", "Outcome (CO)", "Reading material", "Resource", "Status"], rows: plan.map((s, i) => [i + 1, s.plan_date, s.unit, s.topic, s.teaching_method, s.course_outcome, s.reading_material, ownResources.find(r => r.id === s.resource_id)?.title || "", s.conducted ? "Conducted" : "Pending"]) }] })} /><Button disabled={busy} onClick={() => { setEditing(null); setForm(blankPlan()); setOpen(true); }}><Plus className="h-4 w-4" />Add new plan</Button></div></div>
      <div className="overflow-x-auto rounded-lg border border-border bg-card/80"><table className="w-full min-w-[1100px] text-sm"><thead className="bg-primary/10 text-left text-xs text-primary"><tr>{["Lecture", "Plan date", "Unit", "Topic", "Resource", "Method (CDM)", "Outcome (CO)", "Reading material", "Status", "Actions"].map(h => <th key={h} className="px-4 py-4 font-semibold">{h}</th>)}</tr></thead><tbody>{!plan.length ? <tr><td colSpan={10} className="py-12 text-center text-muted-foreground">No lectures planned for this academic year.</td></tr> : plan.map((s, i) => <tr key={s.id} className="border-t border-border align-top">
        <td className="px-4 py-4 tabular-nums">{i + 1}</td><td className="whitespace-nowrap px-4 py-4">{s.plan_date}</td><td className="max-w-36 break-words px-4 py-4">{s.unit || "—"}</td><td className="min-w-48 max-w-72 break-words px-4 py-4 font-medium">{s.topic}</td><td className="max-w-40 break-words px-4 py-4">{ownResources.find(r => r.id === s.resource_id)?.title || "—"}</td><td className="max-w-48 break-words px-4 py-4">{s.teaching_method || "—"}</td><td className="max-w-48 break-words px-4 py-4">{s.course_outcome || "—"}</td><td className="max-w-48 break-words px-4 py-4">{s.reading_material || "—"}</td>
        <td className="px-4 py-3"><Button size="sm" variant="ghost" disabled={busy} onClick={() => perform(() => supabase.from("course_plan_sessions").update({ conducted: !s.conducted, updated_at: new Date().toISOString() }).eq("id", s.id).eq("faculty_id", facultyId), s.conducted ? "Marked as pending." : "Marked as conducted.")}>{s.conducted ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}{s.conducted ? "Conducted" : "Pending"}</Button></td>
        <td className="px-3 py-3"><div className="flex"><Button variant="ghost" size="icon" disabled={busy} aria-label={`Edit lecture ${i + 1}`} onClick={() => { setEditing(s); setForm(planDetailSchema.parse(s)); setOpen(true); }}><Pencil className="h-4 w-4" /></Button><Button variant="ghost" size="icon" disabled={busy} aria-label={`Delete lecture ${i + 1}`} onClick={() => window.confirm("Delete this planned lecture?") && perform(() => supabase.from("course_plan_sessions").delete().eq("id", s.id).eq("faculty_id", facultyId), "Lecture deleted.")}><Trash2 className="h-4 w-4" /></Button></div></td>
      </tr>)}</tbody></table></div>
    </section>
    <Dialog open={open} onOpenChange={value => { if (!busy) setOpen(value); }}><DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl"><DialogTitle>{editing ? "Edit lecture plan" : "Add lecture plan"}</DialogTitle><form className="space-y-4" onSubmit={save}>
      <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-medium">Plan date<input type="date" required className="auth-input mt-2" value={form.plan_date} onChange={e => setForm({ ...form, plan_date: e.target.value })} /></label><label className="text-sm font-medium">Unit<input className="auth-input mt-2" maxLength={160} value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })} /></label></div>
      <label className="block text-sm font-medium">Topic<textarea aria-label="Topic" required rows={2} maxLength={500} className="auth-input mt-2" value={form.topic} onChange={e => setForm({ ...form, topic: e.target.value })} /></label>
      <label className="block text-sm font-medium">Teaching method (CDM)<input className="auth-input mt-2" maxLength={300} value={form.teaching_method} onChange={e => setForm({ ...form, teaching_method: e.target.value })} /></label>
      <label className="block text-sm font-medium">Course outcome (CO)<textarea aria-label="Course outcome (CO)" rows={2} className="auth-input mt-2" maxLength={1000} value={form.course_outcome} onChange={e => setForm({ ...form, course_outcome: e.target.value })} /></label>
      <label className="block text-sm font-medium">Reading material<input className="auth-input mt-2" maxLength={1000} value={form.reading_material} onChange={e => setForm({ ...form, reading_material: e.target.value })} /></label>
      <label className="block text-sm font-medium">Shared resource<select className="auth-input mt-2" value={form.resource_id ?? ""} onChange={e => setForm({ ...form, resource_id: e.target.value || null })}><option value="">No linked file</option>{ownResources.map(r => <option key={r.id} value={r.id}>{r.title}</option>)}</select></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.conducted} onChange={e => setForm({ ...form, conducted: e.target.checked })} />Lecture conducted</label>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save plan"}</Button>
    </form></DialogContent></Dialog>
  </div>;
}