import { DEFAULT_DIVISION, DIVISIONS } from "@/lib/timetable";

/** Use the published timetable, separating the three elective subjects. */
export const MCA_ATTENDANCE_SUBJECTS = [
  ...Object.entries(DIVISIONS[DEFAULT_DIVISION].courses)
    .filter(([key]) => key !== "ELECTIVE")
    .map(([key, course]) => ({ id: key, name: course.name, code: course.code })),
  { id: "FCC", name: "Fundamentals of Cloud Computing", code: "FCC510MJ" },
  { id: "WDE", name: "Web Development", code: "WDE511MJ" },
  { id: "FDS", name: "Fundamentals of Data Science", code: "FDS512MJ" },
];

const aliases: Record<string, string> = {
  cloud: "FCC", "cloud computing": "FCC", dbms: "ADBMS", "advanced dbms theory": "ADBMS",
  python: "PP", "web dev": "WDE", "data science": "FDS",
};

export function canonicalAttendanceSubject(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  const lower = trimmed.toLowerCase();
  const alias = aliases[lower];
  const match = MCA_ATTENDANCE_SUBJECTS.find(s =>
    s.id.toLowerCase() === lower || s.name.toLowerCase() === lower || s.code.toLowerCase() === lower || s.id === alias);
  return match?.name ?? trimmed;
}

export function requireAttendanceSubject(value: string) {
  const subject = canonicalAttendanceSubject(value);
  if (!subject) throw new Error("Choose a lecture subject before saving attendance.");
  return subject;
}