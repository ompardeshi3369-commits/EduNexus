import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Star, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MCA_ATTENDANCE_SUBJECTS } from "@/lib/attendance-subjects";

function Stars({ value, onChange }: { value: number; onChange?: (v: number) => void }) {
  return <div className="flex gap-1" role={onChange ? "radiogroup" : undefined} aria-label="Rating">
    {[1, 2, 3, 4, 5].map(n => onChange
      ? <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => onChange(n)}><Star className={`h-7 w-7 transition ${n <= value ? "fill-primary text-primary" : "text-muted-foreground"}`} /></button>
      : <Star key={n} className={`h-4 w-4 ${n <= Math.round(value) ? "fill-primary text-primary" : "text-muted-foreground"}`} />)}
  </div>;
}

export function StudentFeedback({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const faculty = useQuery({ queryKey: ["feedback-faculty"], queryFn: async () => {
    const { data, error } = await supabase.rpc("list_faculty_for_feedback"); if (error) throw new Error("x"); return data ?? [];
  } });
  const given = useQuery({ queryKey: ["my-feedback", userId], queryFn: async () => {
    const { data, error } = await supabase.from("lecture_feedback").select("faculty_id, subject, rating").eq("student_id", userId); if (error) throw new Error("x"); return data ?? [];
  } });
  const [facultyId, setFacultyId] = useState(""); const [subject, setSubject] = useState(""); const [rating, setRating] = useState(0); const [comment, setComment] = useState(""); const [msg, setMsg] = useState("");
  const already = (given.data ?? []).some(g => g.faculty_id === facultyId && g.subject === subject);
  const send = useMutation({
    mutationFn: async () => {
      if (!facultyId || !subject) throw new Error("Choose a teacher and subject.");
      if (rating < 1) throw new Error("Choose a rating.");
      const { error } = await supabase.from("lecture_feedback").insert({ student_id: userId, faculty_id: facultyId, subject, rating, comment: comment.trim().slice(0, 1000) });
      if (error) throw new Error(error.code === "23505" ? "You already rated this teacher for this subject." : "Could not send feedback.");
    },
    onSuccess: () => { setRating(0); setComment(""); setMsg("Thank you — your feedback was sent anonymously."); void qc.invalidateQueries({ queryKey: ["my-feedback", userId] }); },
    onError: e => setMsg(e.message),
  });
  return <form className="glass-strong space-y-4 rounded-3xl p-5" onSubmit={e => { e.preventDefault(); send.mutate(); }}>
    <div><h2 className="font-display text-lg font-semibold">Rate a lecture</h2><p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground"><ShieldCheck className="h-4 w-4 text-primary" /> Anonymous — teachers only see totals and comments, never your name.</p></div>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm font-medium">Teacher<select value={facultyId} onChange={e => setFacultyId(e.target.value)} className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="">Choose teacher</option>{(faculty.data ?? []).map(f => <option key={f.id} value={f.id}>{f.full_name || "Faculty"}</option>)}</select></label>
      <label className="text-sm font-medium">Subject<select value={subject} onChange={e => setSubject(e.target.value)} className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="">Choose subject</option>{MCA_ATTENDANCE_SUBJECTS.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}</select></label>
    </div>
    {already ? <p className="text-sm text-primary">You already rated this teacher for this subject.</p> : <>
      <Stars value={rating} onChange={setRating} />
      <Textarea aria-label="Comment" placeholder="What went well? What could improve? (optional)" rows={3} maxLength={1000} value={comment} onChange={e => setComment(e.target.value)} />
      <div className="flex flex-wrap items-center gap-3"><Button type="submit" disabled={send.isPending}>{send.isPending ? "Sending…" : "Send feedback"}</Button>{msg && <p role="status" className="text-sm text-muted-foreground">{msg}</p>}</div>
    </>}
  </form>;
}

export function FacultyFeedbackSummary() {
  const q = useQuery({ queryKey: ["feedback-summary"], queryFn: async () => {
    const { data, error } = await supabase.rpc("my_feedback_summary"); if (error) throw new Error("x"); return data ?? [];
  } });
  if (q.isLoading) return <p className="text-muted-foreground">Loading feedback…</p>;
  if (q.isError) return <p className="text-destructive">Could not load feedback.</p>;
  if (!q.data?.length) return <p className="apple-glass rounded-2xl p-6 text-sm text-muted-foreground">No student feedback yet. Students can rate your lectures from their Feedback section.</p>;
  return <div className="grid gap-4 md:grid-cols-2">{q.data.map(s => {
    const total = Number(s.responses); const bars = [s.r5, s.r4, s.r3, s.r2, s.r1].map(Number);
    return <section key={s.subject} className="apple-glass rounded-2xl p-5">
      <h3 className="font-display text-lg font-semibold">{s.subject}</h3>
      <div className="mt-2 flex items-center gap-3"><span className="font-display text-4xl font-semibold">{Number(s.average).toFixed(1)}</span><div><Stars value={Number(s.average)} /><p className="text-xs text-muted-foreground">{total} {total === 1 ? "response" : "responses"}</p></div></div>
      <div className="mt-3 space-y-1">{bars.map((c, i) => <div key={i} className="grid grid-cols-[1.5rem_minmax(0,1fr)_2rem] items-center gap-2 text-xs"><span>{5 - i}★</span><div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${total ? (c / total) * 100 : 0}%` }} /></div><span className="text-right text-muted-foreground">{c}</span></div>)}</div>
      {s.comments.length > 0 && <ul className="mt-4 space-y-2">{s.comments.slice(0, 20).map((c, i) => <li key={i} className="rounded-xl bg-muted/50 p-3 text-sm">“{c}”</li>)}</ul>}
    </section>;
  })}</div>;
}
