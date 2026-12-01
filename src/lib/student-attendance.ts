import { canonicalAttendanceSubject } from "@/lib/attendance-subjects";

/** Rules for a student's own attendance, computed from faculty-saved lecture records. */
export const ATTENDANCE_REQUIREMENT = 75;

export type AttendanceRecord = { session_id: string; faculty_id: string; subject: string; class_title: string; faculty_name: string; session_date: string; slots: string[]; present: boolean };
export type SubjectSummary = { subject: string; faculty: string; held: number; attended: number; percent: number; meets: boolean; needed: number | null; canMiss: number };

/** One saved lecture counts as one lecture, however many periods the teacher ticked. */
const lecturesPerRecord = 1;

/** Lectures to attend in a row to reach the requirement; null when it can never be reached. */
export function lecturesNeeded(attended: number, held: number, target = ATTENDANCE_REQUIREMENT): number | null {
  if (held > 0 && attended * 100 >= target * held) return 0;
  if (target >= 100) return null;
  return Math.ceil((target * held - 100 * attended) / (100 - target));
}

/** Lectures that may still be missed while staying at or above the requirement. */
export function lecturesCanMiss(attended: number, held: number, target = ATTENDANCE_REQUIREMENT): number {
  if (target <= 0) return Infinity;
  return Math.max(0, Math.floor((100 * attended) / target - held));
}

export function summarize(records: AttendanceRecord[], catalogue: readonly { name: string }[] = []) {
  const groups = new Map<string, { subject: string; faculty: string; held: number; attended: number }>();
  for (const entry of catalogue) {
    groups.set(entry.name.toLowerCase(), { subject: entry.name, faculty: "", held: 0, attended: 0 });
  }
  for (const r of records) {
    const subject = canonicalAttendanceSubject(r.subject) || r.class_title || "Lecture";
    const key = subject.toLowerCase();
    const g = groups.get(key) ?? { subject, faculty: r.faculty_name, held: 0, attended: 0 };
    const teachers = new Set(g.faculty.split(" · ").filter(Boolean));
    if (r.faculty_name) teachers.add(r.faculty_name);
    g.faculty = [...teachers].join(" · ");
    g.held += lecturesPerRecord; if (r.present) g.attended += lecturesPerRecord;
    groups.set(key, g);
  }
  const make = (g: { held: number; attended: number }) => ({
    percent: g.held ? Math.floor((g.attended / g.held) * 100) : 0,
    meets: g.held > 0 && g.attended * 100 >= ATTENDANCE_REQUIREMENT * g.held,
    needed: g.held ? lecturesNeeded(g.attended, g.held) : 0,
    canMiss: lecturesCanMiss(g.attended, g.held),
  });
  const subjects: SubjectSummary[] = [...groups.values()].map(g => ({ ...g, ...make(g) })).sort((a, b) => a.subject.localeCompare(b.subject));
  const held = subjects.reduce((a, s) => a + s.held, 0);
  const attended = subjects.reduce((a, s) => a + s.attended, 0);
  const days = new Set(records.map(r => r.session_date)).size;
  const presentDays = new Set(records.filter(r => r.present).map(r => r.session_date)).size;
  return { subjects, held, attended, days, presentDays, ...make({ held, attended }) };
}
