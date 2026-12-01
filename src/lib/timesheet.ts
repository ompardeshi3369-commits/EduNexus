import { z } from "zod";
import Papa from "papaparse";
import { asDivision, DIVISIONS } from "@/lib/timetable";
import { canonicalAttendanceSubject } from "@/lib/attendance-subjects";
import { todayISO, type Course, type PlanSession } from "@/lib/course-plan";

export const planDetailSchema = z.object({
  plan_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v => {
    const date = new Date(v + "T00:00:00Z");
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === v;
  }, "Enter a valid date"),
  unit: z.string().trim().max(160),
  topic: z.string().trim().min(1, "Enter a topic").max(500),
  teaching_method: z.string().trim().max(300),
  course_outcome: z.string().trim().max(1000),
  reading_material: z.string().trim().max(1000),
  resource_id: z.string().uuid().nullable(),
  conducted: z.boolean(),
});
export type PlanDetails = z.infer<typeof planDetailSchema>;
export type TimesheetSession = PlanSession & PlanDetails;
export const blankPlan = (): PlanDetails => ({ plan_date: todayISO(), unit: "", topic: "", teaching_method: "Chalk and board presentation", course_outcome: "", reading_material: "", resource_id: null, conducted: false });

export function parsePlanCsv(text: string): PlanDetails[] {
  const parsed = Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: "greedy", transformHeader: h => h.trim().toLowerCase() });
  if (parsed.errors.length) throw new Error("The CSV is not valid. Check the column headers and rows.");
  if (!parsed.data.length || parsed.data.length > 500) throw new Error("Import between 1 and 500 plan rows.");
  return parsed.data.map((row, index) => {
    const result = planDetailSchema.safeParse({ ...blankPlan(), plan_date: row['date'], topic: row['topic'], unit: row['unit'] || "", teaching_method: row['method'] || "Chalk and board presentation", course_outcome: row['outcome'] || "", reading_material: row['reading'] || "" });
    if (!result.success) throw new Error(`Row ${index + 2}: ${result.error.issues[0]?.message || "Invalid details"}`);
    return result.data;
  });
}

/** One date per matching timetable period; no Sunday or break is a lecture. */
export function matchingPlanDates(course: Pick<Course, "subject" | "division">, start: string, end: string) {
  const division = asDivision(course.division);
  if (!division) throw new Error("Set this course's division to A, B, C or D in Academics first.");
  const from = new Date(start + "T12:00:00"), until = new Date(end + "T12:00:00");
  if (Number.isNaN(from.getTime()) || Number.isNaN(until.getTime()) || until < from || (until.getTime() - from.getTime()) / 86400000 > 366) throw new Error("Choose a date range of up to one year.");
  const wanted = canonicalAttendanceSubject(course.subject);
  const dates: string[] = [];
  for (const day = new Date(from); day <= until; day.setDate(day.getDate() + 1)) {
    if (day.getDay() === 0) continue;
    const index = day.getDay() - 1;
    for (const period of DIVISIONS[division].periods) {
      if (!("slots" in period)) continue;
      const slot = period.slots[index];
      if (!slot) continue;
      const name = DIVISIONS[division].courses[slot.course].name;
      const elective = slot.course === "ELECTIVE" && ["Fundamentals of Cloud Computing", "Web Development", "Fundamentals of Data Science"].includes(wanted);
      if (canonicalAttendanceSubject(name) === wanted || elective) dates.push(todayISO(day));
    }
  }
  return dates;
}