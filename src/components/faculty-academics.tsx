import { useState } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { BookOpenCheck, CalendarPlus, CheckCircle2, Circle, NotebookPen, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ExportButtons } from "@/components/export-buttons";
import { VoiceButton } from "@/components/voice-button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { courseLabel, sessionsConducted, todayISO, type Course, type PlanSession } from "@/lib/course-plan";
import { academicsQuery } from "@/lib/course-plan-queries";

const input = "auth-input mt-1.5";
const append = (prev: string, t: string) => (prev ? prev.trimEnd() + " " : "") + t;


export function FacultyAcademics({ facultyId }: { facultyId: string }) {
  const { data } = useSuspenseQuery(academicsQuery(facultyId));
  const client = useQueryClient();
  const refresh = () => client.invalidateQueries({ queryKey: ["faculty-academics", facultyId] });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const done = async (result: { error: unknown }, ok: string) => {
    if (result.error) {
      console.error("Academics error:", result.error);
      const errMsg = (result.error as any)?.message || "Could not save. Please check the details and try again.";
      setError(errMsg);
      setMessage("");
      return false;
    }
    setError("");
    setMessage(ok);
    await refresh();
    return true;
  };

  return <div className="space-y-6">
    <section className="liquid-glass rounded-3xl p-5">
      <div className="mb-3 flex items-center gap-2"><BookOpenCheck className="h-5 w-5 text-primary" /><h2 className="font-display text-xl font-semibold">Lectures conducted</h2><span className="ml-auto"><ExportButtons disabled={!data.courses.length} build={() => ({ title: "Academics - Lectures and course plan", tables: [{ heading: "Lectures conducted", columns: ["Course", "Sessions conducted"], rows: data.courses.map(c => [courseLabel(c), sessionsConducted(c.id, data.sessions)]) }, ...data.courses.map(c => ({ heading: courseLabel(c), columns: ["#", "Date", c.load_type === "Lab" ? "Problem statement" : "Topic", "Notes", "Status"], rows: data.sessions.filter(x => x.course_id === c.id).map((x, i) => [i + 1, x.plan_date, x.topic, x.taught_notes ?? "", x.conducted ? "Conducted" : "Pending"]) }))] })} /></span></div>
      {data.courses.length === 0 ? <p className="text-sm text-muted-foreground">Add a course in Course plan & schedule to start counting sessions.</p> :
      <table className="w-full text-sm"><thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 font-medium">Course</th><th className="py-2 text-right font-medium">Sessions conducted</th></tr></thead>
        <tbody>{data.courses.map(c => <tr key={c.id} className="border-b border-border/60 last:border-0"><td className="py-2.5">{courseLabel(c)}</td><td className="py-2.5 text-right font-semibold tabular-nums">{sessionsConducted(c.id, data.sessions) || "–"}</td></tr>)}</tbody></table>}
    </section>
    {message && <p role="status" className="text-sm text-primary">{message}</p>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <Tabs defaultValue="today">
      <TabsList className="h-auto gap-1 bg-transparent p-0">
        <TabsTrigger value="today" className="quick-chip gap-2"><NotebookPen className="h-4 w-4" />Today's teaching</TabsTrigger>
        <TabsTrigger value="plan" className="quick-chip gap-2"><CalendarPlus className="h-4 w-4" />Course plan & schedule</TabsTrigger>
      </TabsList>
      <TabsContent value="today" className="pt-5"><TodayTeaching facultyId={facultyId} courses={data.courses} sessions={data.sessions} onDone={done} /></TabsContent>
      <TabsContent value="plan" className="pt-5"><CoursePlan facultyId={facultyId} courses={data.courses} sessions={data.sessions} onDone={done} /></TabsContent>
    </Tabs>
  </div>;
}

type Done = (result: { error: unknown }, ok: string) => Promise<boolean>;

function TodayTeaching({ facultyId, courses, sessions, onDone }: { facultyId: string; courses: Course[]; sessions: PlanSession[]; onDone: Done }) {
  const [courseId, setCourseId] = useState(courses[0]?.id ?? "");
  const [topic, setTopic] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const today = todayISO();
  const planned = sessions.filter(s => s.course_id === courseId && s.plan_date === today);
  const log = sessions.filter(s => s.plan_date === today && s.conducted);
  if (courses.length === 0) return <p className="liquid-glass rounded-3xl p-6 text-sm text-muted-foreground">Add your classes in Course plan & schedule first.</p>;
  async function save(event: React.FormEvent) {
    event.preventDefault(); if (!topic.trim()) return; setBusy(true);
    const ok = await onDone(await supabase.from("course_plan_sessions").insert({ course_id: courseId, faculty_id: facultyId, plan_date: today, topic: topic.trim(), taught_notes: notes.trim(), conducted: true }), "Today's lecture saved");
    if (ok) { setTopic(""); setNotes(""); } setBusy(false);
  }
  async function markPlanned(s: PlanSession) {
    setBusy(true); await onDone(await supabase.from("course_plan_sessions").update({ conducted: true, updated_at: new Date().toISOString() }).eq("id", s.id), "Marked as conducted"); setBusy(false);
  }
  return <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
    <form onSubmit={save} className="liquid-glass space-y-4 rounded-3xl p-6">
      <h3 className="font-display text-lg font-semibold">What did you teach today?</h3>
      <label className="block text-sm font-medium">Class<select className={input} value={courseId} onChange={e => setCourseId(e.target.value)}>{courses.map(c => <option key={c.id} value={c.id}>{courseLabel(c)}</option>)}</select></label>
      {planned.filter(p => !p.conducted).map(p => <div key={p.id} className="flex items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 p-3 text-sm"><span>Planned: {p.topic}</span><Button type="button" size="sm" disabled={busy} onClick={() => markPlanned(p)}>Mark taught</Button></div>)}
      <div className="flex justify-end"><VoiceButton label="Speak topic" onText={t => setTopic(p => append(p, t))} /></div>
      <label className="block text-sm font-medium">Topic taught<input required maxLength={500} className={input} value={topic} onChange={e => setTopic(e.target.value)} placeholder="e.g. Normalization – 2NF and 3NF" /></label>
      <div className="flex justify-end"><VoiceButton label="Speak notes" continuous onText={t => setNotes(p => append(p, t))} /></div>
      <label className="block text-sm font-medium">Notes (optional)<textarea maxLength={2000} rows={3} className={input} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Examples covered, homework given…" /></label>
      <Button type="submit" disabled={busy}><Plus className="h-4 w-4" />Save today's lecture</Button>
    </form>
    <section className="liquid-glass rounded-3xl p-6">
      <h3 className="font-display text-lg font-semibold">Today's log · {new Date().toLocaleDateString([], { day: "numeric", month: "short" })}</h3>
      {log.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">Nothing recorded yet today.</p> :
      <ul className="mt-4 space-y-3">{log.map(s => { const c = courses.find(x => x.id === s.course_id); return <li key={s.id} className="rounded-xl border border-border p-3"><p className="text-xs font-semibold text-primary">{c ? courseLabel(c) : ""}</p><p className="mt-1 text-sm font-medium">{s.topic}</p>{s.taught_notes && <p className="mt-1 text-xs text-muted-foreground">{s.taught_notes}</p>}</li>; })}</ul>}
    </section>
  </div>;
}

function CoursePlan({ facultyId, courses, sessions, onDone }: { facultyId: string; courses: Course[]; sessions: PlanSession[]; onDone: Done }) {
  const [form, setForm] = useState({ subject: "", course_code: "", year: "FY", division: "", batch: "", load_type: "Theory" as "Theory" | "Lab" });
  const [selected, setSelected] = useState(courses[0]?.id ?? "");
  const [planDate, setPlanDate] = useState(todayISO());
  const [planTopic, setPlanTopic] = useState("");
  const [busy, setBusy] = useState(false);
  const course = courses.find(c => c.id === selected) ?? courses[0];
  const plan = sessions.filter(s => s.course_id === course?.id);
  async function addCourse(event: React.FormEvent) {
    event.preventDefault(); if (!form.subject.trim()) return; setBusy(true);
    const result = await supabase.from("faculty_courses").insert({ ...form, subject: form.subject.trim(), faculty_id: facultyId }).select("id").single();
    if (await onDone(result, "Course added") && result.data) { setSelected(result.data.id); setForm({ ...form, subject: "", course_code: "", batch: "" }); }
    setBusy(false);
  }
  async function addPlan(event: React.FormEvent) {
    event.preventDefault(); if (!course || !planTopic.trim()) return; setBusy(true);
    if (await onDone(await supabase.from("course_plan_sessions").insert({ course_id: course.id, faculty_id: facultyId, plan_date: planDate, topic: planTopic.trim() }), "Session scheduled")) setPlanTopic("");
    setBusy(false);
  }
  const act = async (p: PromiseLike<{ error: unknown }>, ok: string) => { setBusy(true); await onDone(await p, ok); setBusy(false); };
  return <div className="space-y-6">
    <form onSubmit={addCourse} className="liquid-glass grid gap-3 rounded-3xl p-6 sm:grid-cols-3 lg:grid-cols-7 lg:items-end">
      <label className="text-sm font-medium sm:col-span-3 lg:col-span-2">Subject<input required maxLength={120} className={input} value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} placeholder="Advanced DBMS" /></label>
      <label className="text-sm font-medium">Code<input maxLength={40} className={input} value={form.course_code} onChange={e => setForm({ ...form, course_code: e.target.value })} placeholder="ADBS03MJ" /></label>
      <label className="text-sm font-medium">Year<select className={input} value={form.year} onChange={e => setForm({ ...form, year: e.target.value })}><option>FY</option><option>SY</option></select></label>
      <label className="text-sm font-medium">Division<input maxLength={20} className={input} value={form.division} onChange={e => setForm({ ...form, division: e.target.value })} placeholder="C" /></label>
      <label className="text-sm font-medium">Type<select className={input} value={form.load_type} onChange={e => setForm({ ...form, load_type: e.target.value === "Lab" ? "Lab" : "Theory" })}><option>Theory</option><option>Lab</option></select></label>
      <Button type="submit" disabled={busy}><Plus className="h-4 w-4" />Add course</Button>
    </form>
    {courses.length > 0 && course && <section className="liquid-glass rounded-3xl p-6">
      <div className="flex flex-wrap gap-2">{courses.map(c => <button key={c.id} type="button" onClick={() => setSelected(c.id)} className={`quick-chip ${c.id === course.id ? "text-primary ring-1 ring-primary/50" : ""}`}>{courseLabel(c)}</button>)}</div>
      <form onSubmit={addPlan} className="mt-5 grid gap-3 sm:grid-cols-[160px_1fr_auto] sm:items-end">
        <label className="text-sm font-medium">Date<input type="date" required className={input} value={planDate} onChange={e => setPlanDate(e.target.value)} /></label>
        <label className="text-sm font-medium">{course.load_type === "Lab" ? "Problem statement" : "Topic"}<input required maxLength={500} className={input} value={planTopic} onChange={e => setPlanTopic(e.target.value)} placeholder={course.load_type === "Lab" ? "Write a Python program to print Fibonacci series" : "Unit 1 – Introduction"} /></label>
        <span className="flex gap-2"><VoiceButton size="icon" label="Speak topic" onText={t => setPlanTopic(p => append(p, t))} /><Button type="submit" disabled={busy}><CalendarPlus className="h-4 w-4" />Schedule</Button></span>
      </form>
      <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[560px] text-sm"><thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 font-medium">#</th><th className="py-2 font-medium">Date</th><th className="py-2 font-medium">{course.load_type === "Lab" ? "Problem statement" : "Topic"}</th><th className="py-2 font-medium">Status</th><th /></tr></thead>
        <tbody>{plan.length === 0 ? <tr><td colSpan={5} className="py-6 text-center text-muted-foreground">No sessions planned yet.</td></tr> : plan.map((s, i) => <tr key={s.id} className="border-b border-border/60 last:border-0">
          <td className="py-2.5 tabular-nums">{i + 1}</td><td className="py-2.5 whitespace-nowrap">{new Date(s.plan_date + "T00:00").toLocaleDateString([], { day: "2-digit", month: "short", year: "numeric" })}</td><td className="py-2.5">{s.topic}</td>
          <td className="py-2.5"><button type="button" disabled={busy} onClick={() => act(supabase.from("course_plan_sessions").update({ conducted: !s.conducted, updated_at: new Date().toISOString() }).eq("id", s.id), s.conducted ? "Marked as pending" : "Marked as conducted")} className={`inline-flex items-center gap-1.5 text-xs font-semibold ${s.conducted ? "text-primary" : "text-muted-foreground"}`}>{s.conducted ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}{s.conducted ? "Conducted" : "Pending"}</button></td>
          <td className="py-2.5 text-right"><Button size="icon" variant="ghost" disabled={busy} aria-label="Delete session" onClick={() => window.confirm("Delete this session?") && act(supabase.from("course_plan_sessions").delete().eq("id", s.id), "Session deleted")}><Trash2 /></Button></td></tr>)}</tbody></table></div>
      <div className="mt-4 text-right"><Button variant="ghost" size="sm" disabled={busy} onClick={() => window.confirm("Delete this course and all its sessions?") && act(supabase.from("faculty_courses").delete().eq("id", course.id), "Course deleted")}><Trash2 />Delete course</Button></div>
    </section>}
  </div>;
}
