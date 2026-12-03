/** MCA-I (Sem I) timetables for Divisions A–D, Academic Year 2026-27, W.E.F. 01.12.2026. */
export const TIMETABLE_WEF = "01.12.2026";
export type Course = { code: string; name: string; faculty: string; grad: string };
export type CourseKey = "PP" | "DSA" | "ADBMS" | "BS" | "SEPM" | "ELECTIVE" | "PBPP" | "PBDSA" | "MP" | "SS" | "IKS" | "HR" | "MENTOR";
export type DivisionId = "A" | "B" | "C" | "D";
export const DIVISION_IDS: DivisionId[] = ["A", "B", "C", "D"];

export type Slot = { course: CourseKey; room: string } | null;
export type Period = { time: string; start: string; slots: Slot[] } | { time: string; start: string; breakLabel: string };
export type Division = { id: DivisionId; room: string; coordinator: string; courses: Record<CourseKey, Course>; periods: Period[] };

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

type Faculty = Record<"PP" | "DSA" | "ADBMS" | "BS" | "SEPM" | "PBPP" | "PBDSA" | "SS" | "IKS", string>;
function buildCourses(f: Faculty): Record<CourseKey, Course> {
  return {
    PP: { code: "PPR501MJ", name: "Python Programming", faculty: f.PP, grad: "grad-1" },
    DSA: { code: "DSA502MJ", name: "Data Structures & Algorithms", faculty: f.DSA, grad: "grad-2" },
    ADBMS: { code: "ADB503MJ", name: "Advanced DBMS", faculty: f.ADBMS, grad: "grad-3" },
    BS: { code: "BST504MJ", name: "Business Statistics", faculty: f.BS, grad: "grad-4" },
    SEPM: { code: "SEP505MJ", name: "Software Engg. & Project Mgmt.", faculty: f.SEPM, grad: "grad-5" },
    ELECTIVE: { code: "FCC510MJ / WDE511MJ / FDS512MJ", name: "Elective I (Cloud / Web Dev / Data Science)", faculty: "Prof. Sakshi Pandit · Prof. Sarika Kore · Dr. Madhavi Shamkuwar", grad: "grad-6" },
    PBPP: { code: "PBP506MJP", name: "Practical Based on Python", faculty: f.PBPP, grad: "grad-1" },
    PBDSA: { code: "PBP506MJP", name: "Practical Based on DSA", faculty: f.PBDSA, grad: "grad-2" },
    MP: { code: "MP541MP", name: "Mini Project", faculty: "All Faculty", grad: "grad-3" },
    SS: { code: "SSI507MJ", name: "Soft Skills – I", faculty: f.SS, grad: "grad-4" },
    IKS: { code: "IKS508MJ", name: "Indian Knowledge System", faculty: f.IKS, grad: "grad-5" },
    HR: { code: "HR-I", name: "Human Rights – I", faculty: "Prof. Gayatri Deokate", grad: "grad-6" },
    MENTOR: { code: "", name: "Mentor Mentee Meeting", faculty: "Class Mentors", grad: "grad-3" },
  };
}

const c = (course: CourseKey, room: string): Slot => ({ course, room });
const EL = c("ELECTIVE", "F2-04 / LAB1 / LAB2");
const SHORT = { time: "11:00 – 11:15", start: "11:00", breakLabel: "Short break" };
const LUNCH = { time: "01:15 – 02:00", start: "13:15", breakLabel: "Lunch break" };
const T = (time: string, start: string, slots: Slot[]): Period => ({ time, start, slots });
const P1 = "09:00 – 10:00", P2 = "10:00 – 11:00", P3 = "11:15 – 12:15", P4 = "12:15 – 01:15", P5 = "02:00 – 03:00", P6 = "03:00 – 04:00";

export const DIVISIONS: Record<DivisionId, Division> = {
  A: {
    id: "A", room: "F2-04", coordinator: "Prof. Vishwas Kenchi",
    courses: buildCourses({ PP: "Prof. Gaurav Gupta", DSA: "Dr. Rupali Pawar", ADBMS: "Prof. Rupali Nirmal", BS: "Prof. Vishwas Kenchi", SEPM: "Prof. Vanita Pawase", PBPP: "Prof. Gaurav Gupta & Prof. Sakshi Pandit", PBDSA: "Dr. Rupali Pawar & Prof. Sarika Kore", SS: "Dr. Nilima Chincholkar", IKS: "Prof. Titir Sharma" }),
    periods: [
      T(P1, "09:00", [c("BS", "F2-04"), EL, c("BS", "F2-04"), c("PP", "F2-04"), c("PP", "F2-04"), c("BS", "F2-04")]),
      T(P2, "10:00", [c("PBPP", "LAB 1"), c("PBPP", "LAB 1"), c("PBDSA", "LAB 2"), c("PBDSA", "LAB 2"), c("ADBMS", "F2-04"), c("PP", "F2-04")]),
      SHORT,
      T(P3, "11:15", [c("DSA", "F2-04"), c("BS", "F2-04"), EL, c("DSA", "F2-04"), EL, c("SEPM", "F2-04")]),
      T(P4, "12:15", [c("SEPM", "F2-04"), c("ADBMS", "F2-04"), c("ADBMS", "F2-04"), c("ADBMS", "F2-04"), c("PP", "F2-04"), c("PP", "F2-04")]),
      LUNCH,
      T(P5, "14:00", [EL, c("DSA", "F2-04"), c("DSA", "F2-04"), c("SEPM", "F2-04"), c("SEPM", "F2-04"), c("MP", "F2-04")]),
      T(P6, "15:00", [c("BS", "F2-04"), c("SEPM", "F2-04"), c("ADBMS", "F2-04"), EL, c("DSA", "F2-04"), c("MENTOR", "F2-04")]),
    ],
  },
  B: {
    id: "B", room: "F2-05", coordinator: "Prof. Vanita Pawase",
    courses: buildCourses({ PP: "Dr. Dinesh Banswal", DSA: "Dr. Sakshi Pandit", ADBMS: "Prof. Rupali Nirmal", BS: "Prof. Vishwas Kenchi", SEPM: "Prof. Vanita Pawase", PBPP: "Dr. Dinesh Banswal & Prof. Rupali Nirmal", PBDSA: "Prof. Sakshi Pandit & Prof. Sarika Kore", SS: "Dr. Nilima Chincholkar", IKS: "Prof. Titir Sharma" }),
    periods: [
      T(P1, "09:00", [c("SEPM", "F2-05"), EL, c("PBDSA", "LAB 2"), c("PBDSA", "LAB 2"), c("PBPP", "LAB 1"), c("PBPP", "LAB 1")]),
      T(P2, "10:00", [c("PP", "F2-05"), c("ADBMS", "F2-05"), c("SEPM", "F2-05"), c("ADBMS", "F2-05"), c("BS", "F2-05"), c("ADBMS", "F2-05")]),
      SHORT,
      T(P3, "11:15", [c("DSA", "F2-05"), c("PP", "F2-05"), EL, c("SEPM", "F2-05"), EL, c("BS", "F2-05")]),
      T(P4, "12:15", [c("ADBMS", "F2-05"), c("SEPM", "F2-05"), c("BS", "F2-05"), c("BS", "F2-05"), c("PP", "F2-05"), c("PP", "F2-05")]),
      LUNCH,
      T(P5, "14:00", [EL, c("DSA", "F2-05"), c("PP", "F2-05"), c("DSA", "F2-05"), c("DSA", "F2-05"), c("MP", "F2-05")]),
      T(P6, "15:00", [c("SEPM", "F2-05"), c("BS", "F2-05"), c("DSA", "F2-05"), EL, c("ADBMS", "F2-05"), c("MENTOR", "F2-05")]),
    ],
  },
  C: {
    id: "C", room: "F2-07", coordinator: "Prof. Shubhangni Dey",
    courses: buildCourses({ PP: "Prof. Gaurav Gupta", DSA: "Prof. Vrushali Godse", ADBMS: "Dr. Pratiksha Kamble", BS: "Prof. Bhupali Bhattu", SEPM: "Prof. Shubhangni Dey", PBPP: "Prof. Gaurav Gupta & Prof. Tanaji Gadhave", PBDSA: "Prof. Vrushali Godse & Prof. Sarika Kore", SS: "Prof. Mrudula Sarawade", IKS: "Prof. Monika Kothawale" }),
    periods: [
      T(P1, "09:00", [c("SEPM", "F4-05"), EL, c("PP", "F4-05"), c("ADBMS", "F4-05"), c("DSA", "F4-05"), c("PBDSA", "LAB 2")]),
      T(P2, "10:00", [c("DSA", "F4-05"), c("PP", "F4-05"), c("PBPP", "LAB 2"), c("PBPP", "LAB 2"), c("PBDSA", "LAB 2"), c("ADBMS", "F4-05")]),
      SHORT,
      T(P3, "11:15", [c("BS", "F4-05"), c("DSA", "F4-05"), EL, c("DSA", "F4-05"), EL, c("BS", "F4-05")]),
      T(P4, "12:15", [c("PP", "F4-05"), c("PP", "F4-05"), c("SEPM", "F4-05"), c("PP", "F4-05"), c("BS", "F4-05"), c("DSA", "F4-05")]),
      LUNCH,
      T(P5, "14:00", [EL, c("BS", "F4-05"), c("ADBMS", "F4-05"), c("SEPM", "F4-05"), c("SEPM", "F4-05"), c("MP", "F2-07")]),
      T(P6, "15:00", [c("ADBMS", "F4-05"), c("SEPM", "F4-05"), c("BS", "F4-05"), EL, c("ADBMS", "F4-05"), c("MENTOR", "F2-07")]),
    ],
  },
  D: {
    id: "D", room: "F4-04", coordinator: "Prof. Vrushali Godse",
    courses: buildCourses({ PP: "Prof. Rupali Kalekar", DSA: "Prof. Vrushali Godse", ADBMS: "Dr. Pratiksha Kamble", BS: "Prof. Bhupali Bhattu", SEPM: "Prof. Shubhangni Dey", PBPP: "Prof. Rupali Kalekar & Dr. Pratiksha Kamble", PBDSA: "Prof. Vrushali Godse & Prof. Sarika Kore", SS: "Prof. Mrudula Sarawade", IKS: "Prof. Monika Kothawale" }),
    periods: [
      T(P1, "09:00", [c("DSA", "F4-04"), EL, c("DSA", "F4-04"), c("BS", "F4-04"), c("ADBMS", "F4-04"), c("BS", "F4-04")]),
      T(P2, "10:00", [c("SEPM", "F4-04"), c("BS", "F4-04"), c("SEPM", "F4-04"), c("SEPM", "F4-04"), c("BS", "F4-04"), c("DSA", "F4-04")]),
      SHORT,
      T(P3, "11:15", [c("ADBMS", "F4-04"), c("PP", "F4-04"), EL, c("PP", "F4-04"), EL, c("PBPP", "LAB 1")]),
      T(P4, "12:15", [c("PP", "F4-04"), c("SEPM", "F4-04"), c("ADBMS", "F4-04"), c("ADBMS", "F4-04"), c("DSA", "F4-04"), c("SEPM", "F4-04")]),
      LUNCH,
      T(P5, "14:00", [EL, c("PBPP", "LAB 1"), c("PP", "F4-04"), c("PBDSA", "LAB 1"), c("PBDSA", "LAB 1"), c("MP", "F4-04")]),
      T(P6, "15:00", [c("BS", "F4-04"), c("DSA", "F4-04"), c("ADBMS", "F4-04"), EL, c("PP", "F4-04"), c("MENTOR", "F4-04")]),
    ],
  },
};

export const DEFAULT_DIVISION: DivisionId = "C";
export function asDivision(v: unknown): DivisionId | null {
  return typeof v === "string" && (DIVISION_IDS as string[]).includes(v) ? (v as DivisionId) : null;
}

/** Monday=0 … Saturday=5; Sunday shows Monday. */
export function timetableDayIndex(date: Date) {
  const d = date.getDay();
  return d === 0 ? 0 : d - 1;
}

export function classesForDay(dayIndex: number, division: DivisionId = DEFAULT_DIVISION) {
  const div = DIVISIONS[division];
  return div.periods.flatMap((p) => {
    if ("breakLabel" in p) return [];
    const slot = p.slots[dayIndex];
    if (!slot) return [];
    const course = div.courses[slot.course];
    return [{ time: p.start, subject: course.name, faculty: course.faculty, room: slot.room, grad: course.grad }];
  });
}
