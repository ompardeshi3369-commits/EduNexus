import { ATTENDANCE_REQUIREMENT, lecturesNeeded } from "@/lib/student-attendance";

export type ReportRecord = { roll_no: string; class_title: string; present: boolean };
export type ReportRow = { rollNo: string; held: number; attended: number; percent: number; needed: number | null };

/** Students of one teacher's records whose overall attendance is below the requirement, grouped by class. */
export function studentsBelowRequirement(records: ReportRecord[], target = ATTENDANCE_REQUIREMENT) {
  const byClass = new Map<string, Map<string, { held: number; attended: number }>>();
  for (const r of records) {
    const cls = byClass.get(r.class_title) ?? new Map<string, { held: number; attended: number }>();
    const s = cls.get(r.roll_no) ?? { held: 0, attended: 0 };
    s.held += 1; if (r.present) s.attended += 1;
    cls.set(r.roll_no, s); byClass.set(r.class_title, cls);
  }
  return [...byClass.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([classTitle, students]) => {
    const rows: ReportRow[] = [...students.entries()]
      .filter(([, s]) => s.held > 0 && s.attended * 100 < target * s.held)
      .map(([rollNo, s]) => ({ rollNo, held: s.held, attended: s.attended, percent: Math.floor((s.attended / s.held) * 100), needed: lecturesNeeded(s.attended, s.held, target) }))
      .sort((a, b) => a.rollNo.localeCompare(b.rollNo));
    return { classTitle, total: students.size, rows };
  });
}
