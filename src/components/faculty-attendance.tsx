import { useEffect, useRef, useState } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { CheckCheck, ClipboardCheck, FileSpreadsheet, History, IdCard, Plus, Save, Trash2, Upload, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ExportButtons } from "@/components/export-buttons";
import { VoiceButton } from "@/components/voice-button";
import { matchRoll, parseVoiceCommands } from "@/lib/voice-attendance";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { LECTURE_SLOTS, mergeStudents, parseSpreadsheetText, parseStudentRows, saveSession, workspaceSchema, type AttendanceSession, type AttendanceWorkspace, type Student } from "@/lib/attendance";
import { withMcaDivisions } from "@/lib/mca-rosters";
import { canonicalAttendanceSubject, MCA_ATTENDANCE_SUBJECTS, requireAttendanceSubject } from "@/lib/attendance-subjects";
import { saveAttendanceToMongo } from "@/lib/mongo-api";

export const attendanceQueryOptions = (facultyId: string) => ({
  queryKey: ["faculty-attendance", facultyId],
  queryFn: async () => {
    try {
      const { data, error } = await supabase.from("faculty_attendance_workspaces").select("data,version").eq("faculty_id", facultyId).maybeSingle();
      if (error || !data) return { workspace: withMcaDivisions({ classes: [], sessions: [] }), version: 1 };
      return { workspace: withMcaDivisions(workspaceSchema.parse(data.data)), version: data.version };
    } catch {
      return { workspace: withMcaDivisions({ classes: [], sessions: [] }), version: 1 };
    }
  },
});

function localDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export function FacultyAttendance({ facultyId, facultyName }: { facultyId: string; facultyName: string }) {
  const queryClient = useQueryClient();
  const query = useSuspenseQuery(attendanceQueryOptions(facultyId));
  const [workspace, setWorkspace] = useState(query.data.workspace);
  const [version, setVersion] = useState(query.data.version);
  const [classId, setClassId] = useState(query.data.workspace.classes[0]?.id ?? "");
  const [date, setDate] = useState(localDate);
  const [slots, setSlots] = useState<string[]>([LECTURE_SLOTS[0] ?? "09:00–10:00"]);
  const [present, setPresent] = useState<string[]>([]);
  const [editing, setEditing] = useState<AttendanceSession | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState<"student" | "import" | "class" | "roll" | null>(null);
  const [rollNo, setRollNo] = useState("");
  const [studentName, setStudentName] = useState("");
  const [classTitle, setClassTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [lectureSubject, setLectureSubject] = useState("");
  const [rollEmail, setRollEmail] = useState("");
  const [newRoll, setNewRoll] = useState("");
  const [paste, setPaste] = useState("");
  const [preview, setPreview] = useState<Omit<Student, "id">[]>([]);
  const [dialogError, setDialogError] = useState("");
  const [importBusy, setImportBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const selectedClass = workspace.classes.find(item => item.id === classId);
  const subjectOptions = [...new Set([...MCA_ATTENDANCE_SUBJECTS.map(s => s.name),
    ...workspace.classes.filter(c => !c.students.some(s => s.rollNo.toUpperCase().startsWith("MC2628"))).map(c => canonicalAttendanceSubject(c.subject)),
    ...(lectureSubject ? [lectureSubject] : [])])];
  const students = editing?.students ?? selectedClass?.students ?? [];
  const records = workspace.sessions.filter(item => item.classId === classId).sort((a, b) => b.date.localeCompare(a.date));
  const dirty = useRef(false);
  const [heard, setHeard] = useState("");
  const [flash, setFlash] = useState<string[]>([]);
  function applyVoice(text: string) {
    const cmds = parseVoiceCommands(text);
    if (!cmds.length) { setHeard(`Heard: "${text}" (no roll number understood)`); return; }
    const notes: string[] = []; const hits: string[] = [];
    let next = present;
    for (const c of cmds) {
      const st = students.find(x => matchRoll(x.rollNo, c.roll));
      if (!st) { notes.push(`Roll ${c.roll} not found`); continue; }
      hits.push(st.id);
      next = c.present ? (next.includes(st.id) ? next : [...next, st.id]) : next.filter(id => id !== st.id);
      notes.push(`roll ${c.roll} ${c.present ? "present" : "absent"}`);
    }
    setPresent(next); if (hits.length) dirty.current = true;
    setHeard(`Heard: ${notes.join(" · ")}`); setFlash(hits); setMessage("");
    window.setTimeout(() => setFlash([]), 1200);
  }
  useEffect(() => {
    const listener = (event: BeforeUnloadEvent) => { if (dirty.current) { event.preventDefault(); event.returnValue = ""; } };
    window.addEventListener("beforeunload", listener);
    return () => window.removeEventListener("beforeunload", listener);
  }, []);

  async function persist(next: AttendanceWorkspace, success: string) {
    setBusy(true); setError(""); setMessage("");
    try {
      const { data: existing } = await supabase
        .from("faculty_attendance_workspaces")
        .select("version")
        .eq("faculty_id", facultyId)
        .maybeSingle();

      const nextVersion = (existing?.version ?? version ?? 0) + 1;

      const { data, error: saveError } = await supabase
        .from("faculty_attendance_workspaces")
        .upsert(
          {
            faculty_id: facultyId,
            data: next,
            version: nextVersion,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "faculty_id" }
        )
        .select("version")
        .maybeSingle();

      if (saveError) {
        console.error("Attendance save error:", saveError);
        throw new Error(saveError.message || "Could not save. Your selections are still here; please try again.");
      }

      const finalVersion = data?.version ?? nextVersion;
      setWorkspace(next);
      setVersion(finalVersion);
      setMessage(success);
      queryClient.setQueryData(attendanceQueryOptions(facultyId).queryKey, { workspace: next, version: finalVersion });
      return true;
    } catch (issue) { setError(issue instanceof Error ? issue.message : "Could not save attendance."); return false; }
    finally { setBusy(false); }
  }
  function resetEntry(nextClassId = classId) { setClassId(nextClassId); setEditing(null); setPresent([]); setLectureSubject(""); setMessage(""); setError(""); dirty.current = false; }
  function changeEntry(action: () => void) {
    if (dirty.current && !window.confirm("Discard unsaved attendance changes?")) return;
    resetEntry(); action();
  }
  function openDialog(mode: "student" | "import" | "class" | "roll") { setDialogError(""); setPreview([]); setPaste(""); setRollNo(""); setStudentName(""); setClassTitle(""); setSubject(""); setRollEmail(""); setNewRoll(""); setDialog(mode); }
  async function addStudents(incoming: Omit<Student, "id">[]) {
    if (!selectedClass || busy) return;
    try {
      const added = incoming.map(student => ({ ...student, id: crypto.randomUUID() }));
      const roster = mergeStudents(selectedClass.students, added);
      const next = { ...workspace, classes: workspace.classes.map(item => item.id === classId ? { ...item, students: roster } : item) };
      if (await persist(next, `${added.length} student${added.length === 1 ? "" : "s"} added.`)) setDialog(null);
    } catch (issue) { setDialogError(issue instanceof Error ? issue.message : "Invalid student list."); }
  }
  async function importFile(file?: File) {
    if (!file) return;
    setImportBusy(true); setDialogError(""); setPreview([]);
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error("Choose a spreadsheet smaller than 5 MB.");
      if (file.name.toLowerCase().endsWith(".xlsx")) {
        const { readSheet } = await import("read-excel-file/browser");
        setPreview(parseStudentRows(await readSheet(file)));
      } else if (file.name.toLowerCase().endsWith(".csv")) setPreview(parseSpreadsheetText(await file.text()));
      else throw new Error("Use an .xlsx or .csv file, or paste cells from your spreadsheet.");
    } catch (issue) { setDialogError(issue instanceof Error ? issue.message : "Unable to read the spreadsheet."); }
    finally { setImportBusy(false); if (fileRef.current) fileRef.current.value = ""; }
  }
  async function submitAttendance() {
    setError("");
    if (!selectedClass || !students.length || !slots.length || !date) { setError("Choose a class, date and at least one period before saving."); return; }
    if (date > localDate()) { setError("Attendance cannot be saved for a future date."); return; }
    let savedSubject: string;
    try { savedSubject = requireAttendanceSubject(lectureSubject); }
    catch (issue) { setError(issue instanceof Error ? issue.message : "Choose a lecture subject."); return; }
    const presentCount = present.filter(id => students.some(student => student.id === id)).length;
    if (!presentCount && !window.confirm("No student is marked present. Save everyone as absent?")) return;
    try {
      const record: AttendanceSession = { id: editing?.id ?? crypto.randomUUID(), classId, date, slots, subject: savedSubject, students, presentIds: present.filter(id => students.some(student => student.id === id)), savedAt: new Date().toISOString() };
      if (await persist(saveSession(workspace, record), "Attendance saved successfully.")) {
        setEditing(record);
        dirty.current = false;
        // Synchronize attendance session directly to MongoDB Atlas
        void saveAttendanceToMongo({
          subject: savedSubject,
          class_title: selectedClass?.title ?? "Class",
          session_date: date,
          slots,
          roster: students.map(s => ({
            student_id: s.id,
            roll_no: s.rollNo,
            name: s.name,
            present: present.includes(s.id),
          })),
        });
      }
    } catch (issue) { setError(issue instanceof Error ? issue.message : "Could not save attendance."); }
  }

  return <div className="space-y-7">
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
      <div><p className="text-xs font-semibold text-primary">CLASS REGISTER</p><h2 className="mt-2 font-display text-2xl font-semibold">Take attendance</h2><p className="mt-2 text-sm text-muted-foreground">{facultyName}</p></div>
      <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={busy} onClick={() => openDialog("roll")}><IdCard className="h-4 w-4" /> Change roll no.</Button><Button variant="outline" disabled={busy} onClick={() => openDialog("class")}><Plus className="h-4 w-4" /> Add class</Button><Button variant="outline" disabled={!selectedClass || busy || !!editing} onClick={() => openDialog("student")}><Plus className="h-4 w-4" /> Add student</Button><Button variant="outline" disabled={!selectedClass || busy || !!editing} onClick={() => openDialog("import")}><FileSpreadsheet className="h-4 w-4" /> Import students</Button></div>
    </header>
    <div className="grid gap-4 md:grid-cols-[2fr_1fr]">
      <label className="space-y-2 text-sm font-semibold"><span>Class & subject</span><select aria-label="Class & subject" className="auth-input" disabled={busy} value={classId} onChange={event => changeEntry(() => resetEntry(event.target.value))}>{workspace.classes.map(item => <option key={item.id} value={item.id}>{item.title} · {item.subject}</option>)}</select></label>
      <label className="space-y-2 text-sm font-semibold"><span>Execution date</span><input aria-label="Execution date" type="date" className="auth-input" value={date} max={localDate()} disabled={busy || !!editing} onChange={event => setDate(event.target.value)} /><span className="block text-xs font-normal text-muted-foreground">{date ? new Date(`${date}T12:00:00`).toLocaleDateString("en-IN", { weekday: "long" }) : ""}</span></label>
    </div>
    <label className="block space-y-2 text-sm font-semibold"><span>Lecture subject</span><select aria-label="Lecture subject" className="auth-input" disabled={busy} value={lectureSubject} onChange={event => { setLectureSubject(event.target.value); dirty.current = true; }}><option value="">Choose subject</option>{subjectOptions.map(name => <option key={name} value={name}>{name}</option>)}</select></label>
    <fieldset disabled={busy || !!editing}><legend className="mb-3 text-sm font-semibold">Lecture periods</legend><div className="flex flex-wrap gap-3">{LECTURE_SLOTS.map(slot => <label key={slot} className="flex cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-xs font-semibold"><Checkbox aria-label={slot} checked={slots.includes(slot)} onCheckedChange={checked => { setSlots(previous => checked ? [...previous, slot] : previous.filter(item => item !== slot)); dirty.current = true; }} />{slot}</label>)}</div></fieldset>
    <div className="flex flex-wrap items-end justify-between gap-4"><div><h3 className="font-display text-xl font-semibold">Students <span className="text-sm text-muted-foreground">({students.length})</span></h3><p className="mt-1 text-xs text-muted-foreground">{present.length} present · {students.length - present.length} absent{students.some(student => student.sample) ? " · Sample students included" : ""}</p>{heard && <p aria-live="polite" className="mt-1 text-xs font-semibold text-primary">{heard}</p>}</div><div className="flex flex-wrap gap-2">{!editing && students.length > 0 && <VoiceButton continuous label="Start voice" stopLabel="Stop voice" onText={applyVoice} />}<Button variant="outline" size="sm" disabled={busy} onClick={() => { setPresent(students.map(student => student.id)); dirty.current = true; }}><CheckCheck className="h-4 w-4" /> Mark all present</Button><Button variant="ghost" size="sm" disabled={busy} onClick={() => { setPresent([]); dirty.current = true; }}><X className="h-4 w-4" /> Clear</Button>{students.some(student => student.sample) && !editing && <Button variant="ghost" size="sm" disabled={busy} onClick={async () => { if (!selectedClass || !window.confirm("Remove the sample students from this class? Saved attendance will stay unchanged.")) return; const next = { ...workspace, classes: workspace.classes.map(item => item.id === classId ? { ...item, students: item.students.filter(student => !student.sample) } : item) }; if (await persist(next, "Sample students removed.")) setPresent(previous => previous.filter(id => next.classes.find(item => item.id === classId)?.students.some(student => student.id === id))); }}><Trash2 className="h-4 w-4" /> Remove samples</Button>}</div></div>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{students.map(student => <label key={student.id} className={`flex min-h-20 cursor-pointer items-center gap-3 rounded-lg border bg-card p-4 transition-colors ${present.includes(student.id) ? "border-primary/50 bg-accent/50" : "border-border"}${flash.includes(student.id) ? " ring-2 ring-primary" : ""}`}><Checkbox aria-label={`Present: ${student.name}`} disabled={busy} checked={present.includes(student.id)} onCheckedChange={checked => { setPresent(previous => checked ? [...previous, student.id] : previous.filter(id => id !== student.id)); dirty.current = true; setMessage(""); }} /><span className="min-w-0"><span className="block break-words text-sm font-semibold">{student.name}</span><span className="mt-1 block text-xs text-muted-foreground">{student.rollNo}{student.sample ? " · Sample" : ""}</span></span></label>)}</div>
    {!students.length && <p className="border-y border-dashed border-border py-10 text-center text-sm text-muted-foreground">No students in this class.</p>}
    <div className="flex flex-wrap items-center justify-between gap-4 border-y border-border py-4"><div aria-live="polite">{message && <p role="status" className="text-sm font-semibold text-primary">{message}</p>}{error && <p role="alert" className="max-w-xl text-sm text-destructive">{error}</p>}{editing && <p className="mt-1 text-xs text-muted-foreground">Editing saved attendance · {editing.date}</p>}</div><div className="flex gap-2">{editing && <Button variant="outline" disabled={busy} onClick={() => changeEntry(() => resetEntry())}>New entry</Button>}<Button disabled={busy || !students.length || !slots.length} onClick={submitAttendance}><Save className="h-4 w-4" />{busy ? "Saving…" : editing ? "Update attendance" : "Save attendance"}</Button></div></div>
    <section><h3 className="mb-4 flex items-center gap-2 font-display text-xl font-semibold"><History className="h-5 w-5 text-primary" /> Attendance history<span className="ml-auto"><ExportButtons disabled={!records.length} build={() => ({ title: `Attendance - ${selectedClass?.title ?? "Class"}`, subtitle: `${selectedClass?.subject ?? ""} · ${facultyName}`, tables: [{ heading: "Summary", columns: ["Date", "Subject", "Periods", "Present", "Absent"], rows: records.map(r => [r.date, canonicalAttendanceSubject(r.subject ?? selectedClass?.subject ?? ""), r.slots.join(", "), r.presentIds.length, r.students.length - r.presentIds.length]) }, ...records.map(r => ({ heading: `${r.date} · ${canonicalAttendanceSubject(r.subject ?? selectedClass?.subject ?? "")} · ${r.slots.join(", ")}`, columns: ["Roll No", "Name", "Status"], rows: r.students.map(st => [st.rollNo, st.name, r.presentIds.includes(st.id) ? "Present" : "Absent"]) }))] })} /></span></h3>{!records.length ? <p className="text-sm text-muted-foreground">No attendance saved for this class yet.</p> : <div className="divide-y divide-border">{records.map(record => <div key={record.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div><p className="text-sm font-semibold">{record.date} · {canonicalAttendanceSubject(record.subject ?? selectedClass?.subject ?? "")} · {record.slots.join(", ")}</p><p className="mt-1 text-xs text-muted-foreground">{record.presentIds.length} present · {record.students.length - record.presentIds.length} absent</p></div><Button size="sm" variant="outline" disabled={busy} onClick={() => changeEntry(() => { setEditing(record); setDate(record.date); setSlots(record.slots); setPresent(record.presentIds); setLectureSubject(canonicalAttendanceSubject(record.subject ?? selectedClass?.subject ?? "")); })}><ClipboardCheck className="h-4 w-4" /> Open record</Button></div>)}</div>}</section>
    <Dialog open={dialog !== null} onOpenChange={open => { if (!open && !busy) setDialog(null); }}><DialogContent className="max-h-[85vh] overflow-y-auto"><DialogHeader><DialogTitle>{dialog === "roll" ? "Change a student's roll number" : dialog === "student" ? "Add student" : dialog === "class" ? "Add class" : "Import class students"}</DialogTitle><DialogDescription>{dialog === "roll" ? "Students can't change a linked roll number themselves. Enter the email they signed up with and the correct official roll number." : dialog === "import" ? "Excel (.xlsx), CSV, or cells copied from Google Sheets. Include Roll No and Name headers." : dialog === "student" ? "Add a student to the selected class register." : "Create a class register for your subject."}</DialogDescription></DialogHeader>
      {dialog === "student" && <form className="space-y-4" onSubmit={event => { event.preventDefault(); if (rollNo.trim() && studentName.trim()) void addStudents([{ rollNo: rollNo.trim(), name: studentName.trim(), sample: false }]); }}><label className="block space-y-2 text-sm"><span>Roll number</span><input required className="auth-input" value={rollNo} onChange={event => setRollNo(event.target.value)} /></label><label className="block space-y-2 text-sm"><span>Student name</span><input required className="auth-input" value={studentName} onChange={event => setStudentName(event.target.value)} /></label><Button type="submit" disabled={busy}><Plus className="h-4 w-4" />{busy ? "Saving…" : "Add student"}</Button></form>}
      {dialog === "roll" && <form className="space-y-4" onSubmit={async event => { event.preventDefault(); setDialogError(""); setBusy(true); const { error: rpcError } = await supabase.rpc("staff_set_student_roll_no", { student_email: rollEmail, new_roll: newRoll }); setBusy(false); if (rpcError) { const m = rpcError.message; setDialogError(m.includes("NO_STUDENT") ? "No student account uses that email." : m.includes("ROLL_INVALID") ? "That roll number is not on the official MCA-I list." : m.includes("ROLL_TAKEN") || m.includes("unique") ? "That roll number is already linked to another account." : "Could not change the roll number. Please try again."); return; } setDialog(null); setMessage("Roll number updated. The student's attendance now follows the new number."); }}><label className="block space-y-2 text-sm"><span>Student email</span><input required type="email" className="auth-input" value={rollEmail} onChange={event => setRollEmail(event.target.value)} /></label><label className="block space-y-2 text-sm"><span>New roll number</span><input required placeholder="MC2628045" className="auth-input" value={newRoll} onChange={event => setNewRoll(event.target.value.toUpperCase())} /></label>{dialogError && <p role="alert" className="text-sm text-destructive">{dialogError}</p>}<Button type="submit" disabled={busy}><IdCard className="h-4 w-4" />Save roll number</Button></form>}
      {dialog === "class" && <form className="space-y-4" onSubmit={async event => { event.preventDefault(); const id = crypto.randomUUID(); const next = { ...workspace, classes: [...workspace.classes, { id, title: classTitle.trim(), subject: subject.trim(), students: [] }] }; if (classTitle.trim() && subject.trim() && await persist(next, "Class added.")) { resetEntry(id); setDialog(null); } }}><label className="block space-y-2 text-sm"><span>Class name</span><input required placeholder="MCA · First year · Division A" className="auth-input" value={classTitle} onChange={event => setClassTitle(event.target.value)} /></label><label className="block space-y-2 text-sm"><span>Subject</span><input required className="auth-input" value={subject} onChange={event => setSubject(event.target.value)} /></label><Button type="submit" disabled={busy}><Plus className="h-4 w-4" />Add class</Button></form>}
      {dialog === "import" && <div className="space-y-4"><input type="file" accept=".xlsx,.csv" ref={fileRef} className="sr-only" aria-label="Student spreadsheet" onChange={event => void importFile(event.target.files?.[0])} /><Button variant="outline" disabled={busy || importBusy} onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4" />{importBusy ? "Reading spreadsheet…" : "Choose Excel or CSV"}</Button><label className="block space-y-2 text-sm"><span>Paste spreadsheet cells</span><textarea className="auth-input min-h-32 font-mono text-xs" placeholder={"Roll No\tName\n001\tStudent name"} value={paste} onChange={event => { setPaste(event.target.value); setPreview([]); }} /></label><Button variant="outline" disabled={!paste.trim() || busy || importBusy} onClick={() => { try { setPreview(parseSpreadsheetText(paste)); setDialogError(""); } catch (issue) { setDialogError(issue instanceof Error ? issue.message : "Invalid spreadsheet."); setPreview([]); } }}>Preview students</Button>{preview.length > 0 && <div><p className="mb-2 text-sm font-semibold">{preview.length} students ready to add</p><div className="max-h-44 overflow-y-auto divide-y divide-border">{preview.map(student => <p key={student.rollNo} className="py-2 text-xs">{student.rollNo} · {student.name}</p>)}</div><Button className="mt-4" disabled={busy} onClick={() => void addStudents(preview)}><Plus className="h-4 w-4" />{busy ? "Saving…" : `Add ${preview.length} students`}</Button></div>}</div>}
      {(dialogError || error) && <p role="alert" className="text-sm text-destructive">{dialogError || error}</p>}
    </DialogContent></Dialog>
  </div>;
}