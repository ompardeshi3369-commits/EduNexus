import { z } from "zod";

export const studentSchema = z.object({ id: z.string(), rollNo: z.string().trim().min(1), name: z.string().trim().min(1), sample: z.boolean().optional() });
export const classSchema = z.object({ id: z.string(), title: z.string().trim().min(1), subject: z.string().trim().min(1), students: z.array(studentSchema) });
export const sessionSchema = z.object({ id: z.string(), classId: z.string(), date: z.string(), slots: z.array(z.string()).min(1), subject: z.string().optional(), students: z.array(studentSchema), presentIds: z.array(z.string()), savedAt: z.string() });
export const workspaceSchema = z.object({ classes: z.array(classSchema), sessions: z.array(sessionSchema) });
export type Student = z.infer<typeof studentSchema>;
export type AttendanceClass = z.infer<typeof classSchema>;
export type AttendanceSession = z.infer<typeof sessionSchema>;
export type AttendanceWorkspace = z.infer<typeof workspaceSchema>;
export const LECTURE_SLOTS = ["09:00–10:00", "10:00–11:00", "11:15–12:15", "12:15–13:15", "14:00–15:00", "15:00–16:00", "16:00–17:00"];

const headerKey = (value: unknown) => String(value ?? "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
const rollHeaders = ["rollno", "rollnumber", "registrationno", "registrationnumber", "studentid"];
const nameHeaders = ["name", "studentname", "fullname"];

/** Accepts spreadsheet cell rows, with explicit headers and all-or-nothing validation. */
export function parseStudentRows(rows: unknown[][]): Omit<Student, "id">[] {
  const nonempty = rows.filter(row => row.some(cell => String(cell ?? "").trim()));
  const header = nonempty[0]?.map(headerKey) ?? [];
  const rollIndex = header.findIndex(value => rollHeaders.includes(value));
  const nameIndex = header.findIndex(value => nameHeaders.includes(value));
  if (rollIndex < 0 || nameIndex < 0) throw new Error('Include columns named "Roll No" and "Name".');
  const seen = new Set<string>();
  const result = nonempty.slice(1).map((row, index) => {
    const rollNo = String(row[rollIndex] ?? "").trim();
    const name = String(row[nameIndex] ?? "").trim();
    if (!rollNo || !name) throw new Error(`Row ${index + 2}: both roll number and name are required.`);
    const key = rollNo.toLowerCase();
    if (seen.has(key)) throw new Error(`Duplicate roll number: ${rollNo}.`);
    seen.add(key);
    return { rollNo, name, sample: false };
  });
  if (!result.length) throw new Error("No students found in the spreadsheet.");
  return result;
}

/** Parses quoted CSV or tab-separated text copied from Excel / Google Sheets. */
export function parseSpreadsheetText(text: string): Omit<Student, "id">[] {
  const delimiter = text.includes("\t") ? "\t" : ",";
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (quoted && text[i + 1] === '"') { cell += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && char === delimiter) { row.push(cell); cell = ""; }
    else if (!quoted && (char === "\n" || char === "\r")) {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += char;
  }
  if (quoted) throw new Error("A quoted cell is incomplete.");
  row.push(cell); rows.push(row);
  return parseStudentRows(rows);
}

export function mergeStudents(existing: Student[], incoming: Student[]): Student[] {
  const seen = new Set(existing.map(student => student.rollNo.toLowerCase()));
  for (const student of incoming) {
    const key = student.rollNo.toLowerCase();
    if (seen.has(key)) throw new Error(`Roll number ${student.rollNo} already exists in this class.`);
    seen.add(key);
  }
  return [...existing, ...incoming];
}

/** Overlapping periods cannot be recorded twice for the same class and date. */
export function saveSession(workspace: AttendanceWorkspace, session: AttendanceSession): AttendanceWorkspace {
  const overlap = workspace.sessions.find(record => record.classId === session.classId && record.date === session.date && record.id !== session.id && record.slots.some(slot => session.slots.includes(slot)));
  if (overlap) throw new Error("Attendance already exists for one of these periods. Open the saved record to edit it.");
  return { ...workspace, sessions: [...workspace.sessions.filter(record => record.id !== session.id), session] };
}