import { useRef, useState } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Download, Eye, FileText, Image, Pencil, Trash2, UploadCloud, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { MCA_ATTENDANCE_SUBJECTS } from "@/lib/attendance-subjects";
import { fileSizeLabel, resourceSchema, resourceVisibleToStudent, safeFileName } from "@/lib/resource-sharing";

type Resource = Tables<"course_resources">;
export const resourcesQuery = (userId: string) => ({
  queryKey: ["course-resources", userId],
  queryFn: async () => {
    try {
      const result = await supabase.from("course_resources").select("*").order("created_at", { ascending: false });
      if (result.error) return [];
      return result.data ?? [];
    } catch {
      return [];
    }
  },
});

export function ResourceLibrary({ userId, faculty = false, division }: { userId: string; faculty?: boolean; division?: string | null }) {
  const { data } = useSuspenseQuery(resourcesQuery(userId));
  const client = useQueryClient();
  const [form, setForm] = useState({ title: "", description: "", subject: "", division: "ALL" as "ALL" | "A" | "B" | "C" | "D" });
  const [file, setFile] = useState<File | null>(null);
  const [editing, setEditing] = useState<Resource | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [subject, setSubject] = useState("");
  const [group, setGroup] = useState("");
  const [preview, setPreview] = useState<{ url: string; title: string } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const refresh = () => Promise.all([client.invalidateQueries({ queryKey: ["course-resources"] }), client.invalidateQueries({ queryKey: ["faculty-academics", userId] })]);
  function reset() {
    setEditing(null); setFile(null); setForm({ title: "", description: "", subject: "", division: "ALL" });
    if (fileInput.current) fileInput.current.value = "";
  }
  async function save(event: React.FormEvent) {
    event.preventDefault(); setError(""); setMessage("");
    const checked = resourceSchema.safeParse(form);
    if (!checked.success) { setError(checked.error.issues[0]?.message || "Check the details."); return; }
    if (!editing && (!file || file.size === 0)) { setError("Choose a non-empty file to share."); return; }
    setBusy(true);
    let uploadedPath: string | null = null;
    try {
      if (editing) {
        const result = await supabase.from("course_resources").update(checked.data).eq("id", editing.id).eq("faculty_id", userId);
        if (result.error) throw result.error;
      } else if (file) {
        const id = crypto.randomUUID();
        const path = `${userId}/${id}/${safeFileName(file.name)}`;
        const upload = await supabase.storage.from("course-resources").upload(path, file, { contentType: file.type || "application/octet-stream", upsert: false });
        if (upload.error) throw upload.error;
        uploadedPath = path;
        const result = await supabase.from("course_resources").insert({ ...checked.data, id, faculty_id: userId, file_path: path, file_name: file.name.slice(0, 255), mime_type: file.type || "application/octet-stream", file_size: file.size });
        if (result.error) throw result.error;
      }
      setMessage(editing ? "Resource details updated." : "File shared with students."); reset(); await refresh();
    } catch (cause) {
      if (uploadedPath) await supabase.storage.from("course-resources").remove([uploadedPath]);
      setError(cause instanceof Error ? cause.message : typeof cause === "object" && cause && "message" in cause ? String(cause.message) : "Could not share the file. Try again.");
    } finally { setBusy(false); }
  }
  async function access(resource: Resource, download: boolean) {
    setError("");
    const image = /^image\/(png|jpeg|webp|gif|avif)$/.test(resource.mime_type);
    const tab = !download && !image ? window.open("", "_blank") : null;
    if (!download && !image && !tab) { setError("Allow pop-ups to open this file, or use Download."); return; }
    try {
      const result = await supabase.storage.from("course-resources").createSignedUrl(resource.file_path, 60, download ? { download: resource.file_name } : {});
      if (result.error) throw result.error;
      if (download) {
        const a = document.createElement("a"); a.href = result.data.signedUrl; a.download = resource.file_name; document.body.appendChild(a); a.click(); a.remove();
      } else if (image) setPreview({ url: result.data.signedUrl, title: resource.title });
      else if (tab) { tab.opener = null; tab.location.href = result.data.signedUrl; }
    } catch { tab?.close(); setError("Unable to open this file. Refresh and try again."); }
  }
  async function remove(resource: Resource) {
    if (!window.confirm(`Remove “${resource.title}” from student resources?`)) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const result = await supabase.from("course_resources").delete().eq("id", resource.id).eq("faculty_id", userId);
      if (result.error) throw result.error;
      const storage = await supabase.storage.from("course-resources").remove([resource.file_path]);
      if (editing?.id === resource.id) reset();
      await refresh();
      setMessage(storage.error ? "Removed from students. The stored file could not be cleaned up." : "Resource removed.");
    } catch { setError("Could not remove this resource. Try again."); }
    finally { setBusy(false); }
  }
  const visible = data.filter(r => (faculty || resourceVisibleToStudent(r.division, division ?? null)) && (!subject || r.subject === subject) && (!group || r.division === group));
  return <div className="space-y-7">
    {faculty && <form onSubmit={save} className="space-y-4 border-b border-border pb-7">
      <div className="flex items-center gap-3"><UploadCloud className="h-6 w-6 text-primary" /><h2 className="font-display text-xl font-semibold">{editing ? "Edit resource" : "Share a resource"}</h2>{editing && <Button type="button" variant="ghost" size="icon" aria-label="Cancel editing" onClick={reset}><X /></Button>}</div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <label className="text-sm font-medium">Title<input className="auth-input mt-2" required maxLength={160} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Unit 1 · Cloud computing notes" /></label>
        <label className="text-sm font-medium">Subject<select className="auth-input mt-2" required value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })}><option value="">Choose subject</option>{MCA_ATTENDANCE_SUBJECTS.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}</select></label>
        <label className="text-sm font-medium">Share with<select className="auth-input mt-2" value={form.division} onChange={e => setForm({ ...form, division: resourceSchema.shape.division.parse(e.target.value) })}>{["ALL", "A", "B", "C", "D"].map(d => <option key={d} value={d}>{d === "ALL" ? "All divisions" : `Division ${d}`}</option>)}</select></label>
      </div>
      <label className="block text-sm font-medium">Notes / description<textarea aria-label="Notes / description" className="auth-input mt-2" rows={2} maxLength={2000} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></label>
      {!editing && <label className="block text-sm font-medium">File<input ref={fileInput} type="file" className="auth-input mt-2" onChange={e => { const chosen = e.target.files?.[0] ?? null; setFile(chosen); if (chosen && !form.title) setForm({ ...form, title: chosen.name.replace(/\.[^.]+$/, "").slice(0, 160) }); }} /></label>}
      <Button disabled={busy} type="submit"><UploadCloud className="h-4 w-4" />{busy ? "Saving…" : editing ? "Save changes" : "Upload & share"}</Button>
    </form>}
    {message && <p role="status" className="text-sm text-primary">{message}</p>}{error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {!faculty && !division && <p className="text-sm text-muted-foreground">Showing materials for all divisions. Set your division in My Profile to see your class files too.</p>}
    <section>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold text-primary">STUDY MATERIALS</p><h2 className="mt-1 font-display text-xl font-semibold">{faculty ? "Shared files" : "Your resource library"} <span className="text-sm text-muted-foreground">({visible.length})</span></h2></div>
        <div className="flex max-w-full flex-wrap gap-3"><label className="min-w-0 text-xs font-medium">Subject<select className="auth-input mt-1 max-w-64" value={subject} onChange={e => setSubject(e.target.value)}><option value="">All subjects</option>{Array.from(new Set(data.map(r => r.subject))).sort().map(s => <option key={s}>{s}</option>)}</select></label>{faculty && <label className="text-xs font-medium">Division<select className="auth-input mt-1" value={group} onChange={e => setGroup(e.target.value)}><option value="">All shared files</option>{["ALL", "A", "B", "C", "D"].map(d => <option key={d} value={d}>{d === "ALL" ? "All divisions" : `Division ${d}`}</option>)}</select></label>}</div>
      </div>
      {visible.length === 0 ? <div className="py-12 text-center"><FileText className="mx-auto h-10 w-10 text-muted-foreground" /><p className="mt-4 text-sm text-muted-foreground">No resources shared here yet.</p></div> : <div className="grid gap-4 md:grid-cols-2">{visible.map(r => <article key={r.id} className="min-w-0 rounded-lg border border-border bg-card/80 p-5">
        <div className="flex items-start gap-3"><span className="shrink-0 rounded-lg bg-primary/10 p-3 text-primary">{r.mime_type.startsWith("image/") ? <Image className="h-5 w-5" /> : <FileText className="h-5 w-5" />}</span><div className="min-w-0"><p className="text-xs font-medium text-primary">{r.subject} · {r.division === "ALL" ? "All divisions" : `Division ${r.division}`}</p><h3 className="mt-1 break-words font-semibold">{r.title}</h3><p className="mt-1 text-xs text-muted-foreground">{r.faculty_name || "Faculty"} · {new Date(r.created_at).toLocaleDateString("en-IN")}</p></div></div>
        {r.description && <p className="mt-4 whitespace-pre-wrap break-words text-sm text-muted-foreground">{r.description}</p>}
        <p className="mt-4 truncate text-xs text-muted-foreground" title={r.file_name}>{r.file_name} · {fileSizeLabel(r.file_size)}</p>
        <div className="mt-4 flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={() => access(r, true)}><Download className="h-4 w-4" />Download</Button>{(/^image\/(png|jpeg|webp|gif|avif)$/.test(r.mime_type) || r.mime_type === "application/pdf") && <Button variant="ghost" size="sm" onClick={() => access(r, false)}><Eye className="h-4 w-4" />Preview</Button>}{faculty && r.faculty_id === userId && <><Button size="icon" variant="ghost" disabled={busy} aria-label={`Edit ${r.title}`} onClick={() => { setEditing(r); setForm(resourceSchema.parse(r)); }}><Pencil className="h-4 w-4" /></Button><Button size="icon" variant="ghost" disabled={busy} aria-label={`Delete ${r.title}`} onClick={() => remove(r)}><Trash2 className="h-4 w-4" /></Button></>}</div>
      </article>)}</div>}
    </section>
    <Dialog open={!!preview} onOpenChange={open => { if (!open) setPreview(null); }}><DialogContent className="max-w-3xl"><DialogTitle>{preview?.title}</DialogTitle>{preview && <img src={preview.url} alt={preview.title} className="max-h-[70vh] w-full object-contain" />}</DialogContent></Dialog>
  </div>;
}