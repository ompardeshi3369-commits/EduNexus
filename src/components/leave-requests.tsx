import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarPlus, Check, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Leave = { id: string; student_name: string; roll_no: string | null; division: string | null; from_date: string; to_date: string; reason: string; status: string; reviewer_name: string; reviewer_note: string; created_at: string };
const cols = "id, student_name, roll_no, division, from_date, to_date, reason, status, reviewer_name, reviewer_note, created_at";
const fmt = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const today = () => new Date().toISOString().slice(0, 10);

function StatusPill({ status }: { status: string }) {
  const tone = status === "approved" ? "bg-primary/10 text-primary" : status === "rejected" ? "bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground";
  return <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold capitalize ${tone}`}>{status}</span>;
}

export function StudentLeave({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["my-leaves", userId], queryFn: async () => {
    const { data, error } = await supabase.from("leave_applications").select(cols).eq("student_id", userId).order("created_at", { ascending: false });
    if (error) {
      console.warn("Could not load leave requests:", error.message);
      return [];
    }
    return (data ?? []) as Leave[];
  } });
  const [from, setFrom] = useState(today()); const [to, setTo] = useState(today()); const [reason, setReason] = useState(""); const [msg, setMsg] = useState("");
  const apply = useMutation({
    mutationFn: async () => {
      if (to < from) throw new Error("End date must be on or after the start date.");
      if (reason.trim().length < 3) throw new Error("Write a short reason.");
      const { error } = await supabase.from("leave_applications").insert({ student_id: userId, from_date: from, to_date: to, reason: reason.trim().slice(0, 1000) });
      if (error) {
        console.error("Leave application error:", error);
        throw new Error(error.message || "Could not send the request. Leave can be up to 60 days.");
      }
    },
    onSuccess: () => { setReason(""); setMsg("Leave request sent to faculty."); void qc.invalidateQueries({ queryKey: ["my-leaves", userId] }); },
    onError: e => setMsg(e.message),
  });
  return <div className="space-y-5">
    <form className="glass-strong space-y-3 rounded-3xl p-5" onSubmit={e => { e.preventDefault(); apply.mutate(); }}>
      <h2 className="flex items-center gap-2 font-display text-lg font-semibold"><CalendarPlus className="h-5 w-5 text-primary" /> Apply for leave</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium">From<Input type="date" value={from} onChange={e => setFrom(e.target.value)} className="mt-1" required /></label>
        <label className="text-sm font-medium">To<Input type="date" value={to} min={from} onChange={e => setTo(e.target.value)} className="mt-1" required /></label>
      </div>
      <label className="block text-sm font-medium">Reason<Textarea value={reason} maxLength={1000} rows={3} onChange={e => setReason(e.target.value)} className="mt-1" /></label>
      <div className="flex flex-wrap items-center gap-3"><Button type="submit" disabled={apply.isPending}>{apply.isPending ? "Sending…" : "Send request"}</Button>{msg && <p role="status" className="text-sm text-muted-foreground">{msg}</p>}</div>
    </form>
    <section className="glass rounded-3xl p-5">
      <h2 className="mb-3 font-display text-lg font-semibold">My leave requests</h2>
      {q.isError ? <p className="text-sm text-destructive">Could not load leave requests.</p> : !q.data?.length ? <p className="text-sm text-muted-foreground">{q.isLoading ? "Loading…" : "No leave requests yet."}</p> :
        <ul className="divide-y divide-border">{q.data.map(l => <li key={l.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 py-3">
          <div className="min-w-0"><p className="text-sm font-semibold">{fmt(l.from_date)}{l.to_date !== l.from_date ? ` – ${fmt(l.to_date)}` : ""}</p><p className="break-words text-xs text-muted-foreground">{l.reason}</p>
            {l.status !== "pending" && <p className="mt-1 text-[11px] text-muted-foreground">By {l.reviewer_name || "faculty"}{l.reviewer_note ? ` · “${l.reviewer_note}”` : ""}</p>}</div>
          <StatusPill status={l.status} /></li>)}</ul>}
    </section>
  </div>;
}

export function FacultyLeaveReview() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<"pending" | "all">("pending");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const q = useQuery({ queryKey: ["leave-review"], queryFn: async () => {
    const { data, error } = await supabase.from("leave_applications").select(cols).order("created_at", { ascending: false }).limit(300);
    if (error) throw new Error("Could not load requests."); return data as Leave[];
  } });
  const review = useMutation({
    mutationFn: async ({ id, decision }: { id: string; decision: "approved" | "rejected" }) => {
      const { error } = await supabase.rpc("review_leave", { leave_id: id, decision, note: (notes[id] ?? "").slice(0, 500) });
      if (error) throw new Error("Could not update — it may already be reviewed.");
    },
    onSuccess: () => { setError(""); void qc.invalidateQueries({ queryKey: ["leave-review"] }); },
    onError: e => setError(e.message),
  });
  const list = (q.data ?? []).filter(l => filter === "all" || l.status === "pending");
  return <div className="space-y-4">
    <div className="flex gap-2">{(["pending", "all"] as const).map(f => <Button key={f} size="sm" variant={filter === f ? "default" : "outline"} onClick={() => setFilter(f)}>{f === "pending" ? "Pending" : "All requests"}</Button>)}</div>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {q.isError ? <p className="text-sm text-destructive">Could not load requests.</p> : !list.length ? <p className="text-sm text-muted-foreground">{q.isLoading ? "Loading…" : "No leave requests."}</p> :
      <ul className="space-y-3">{list.map(l => <li key={l.id} className="apple-glass rounded-2xl p-4">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3"><div className="min-w-0"><p className="font-semibold">{l.student_name || "Student"} <span className="text-xs font-normal text-muted-foreground">{l.roll_no ?? "No roll"}{l.division ? ` · Div ${l.division}` : ""}</span></p>
          <p className="text-sm">{fmt(l.from_date)}{l.to_date !== l.from_date ? ` – ${fmt(l.to_date)}` : ""}</p><p className="mt-1 break-words text-sm text-muted-foreground">{l.reason}</p></div><StatusPill status={l.status} /></div>
        {l.status === "pending" ? <div className="mt-3 flex flex-wrap items-center gap-2">
          <Input aria-label={`Note for ${l.student_name}`} placeholder="Note (optional)" maxLength={500} className="h-9 max-w-xs" value={notes[l.id] ?? ""} onChange={e => setNotes(n => ({ ...n, [l.id]: e.target.value }))} />
          <Button size="sm" disabled={review.isPending} onClick={() => review.mutate({ id: l.id, decision: "approved" })}><Check className="h-4 w-4" /> Approve</Button>
          <Button size="sm" variant="outline" disabled={review.isPending} onClick={() => review.mutate({ id: l.id, decision: "rejected" })}><X className="h-4 w-4" /> Reject</Button>
        </div> : <p className="mt-2 text-xs text-muted-foreground">Reviewed by {l.reviewer_name || "staff"}{l.reviewer_note ? ` · “${l.reviewer_note}”` : ""}</p>}
      </li>)}</ul>}
  </div>;
}
