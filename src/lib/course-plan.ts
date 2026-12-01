export type Course = { id: string; faculty_id: string; subject: string; course_code: string; year: string; division: string; batch: string; load_type: "Theory" | "Lab" };
export type PlanSession = { id: string; course_id: string; faculty_id: string; plan_date: string; topic: string; conducted: boolean; taught_notes: string };

/** "Theory::Advanced DBMS::FY-C" style label, matching the college ERP. */
export function courseLabel(c: Pick<Course, "load_type" | "subject" | "year" | "division">) {
  const group = [c.year, c.division].filter(Boolean).join("-");
  return [c.load_type, c.subject, group].filter(Boolean).join(" · ");
}

/** Only sessions marked conducted count as lectures taken. */
export function sessionsConducted(courseId: string, sessions: Pick<PlanSession, "course_id" | "conducted">[]) {
  return sessions.filter(s => s.course_id === courseId && s.conducted).length;
}

export function todayISO(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}
