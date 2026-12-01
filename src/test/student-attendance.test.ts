import { describe, expect, it } from "vitest";
import { lecturesNeeded, lecturesCanMiss, summarize, type AttendanceRecord } from "@/lib/student-attendance";
import { MCA_ATTENDANCE_SUBJECTS, requireAttendanceSubject } from "@/lib/attendance-subjects";

const rec = (p: Partial<AttendanceRecord>): AttendanceRecord => ({ session_id: crypto.randomUUID(), faculty_id: "f1", subject: "DBMS", class_title: "Div C", faculty_name: "Neha", session_date: "2026-11-02", slots: ["09:00–10:00"], present: true, ...p });

describe("student attendance", () => {
  it("meets 75% only when actually reached, not when rounding up", () => {
    const s = summarize([...Array(3)].map(() => rec({})).concat([rec({ present: false })]));
    expect(s.percent).toBe(75); expect(s.meets).toBe(true);
    const near = summarize([...Array(74)].map(() => rec({})).concat([...Array(26)].map(() => rec({ present: false })), [rec({ present: false })]));
    expect(near.meets).toBe(false);
  });
  it("counts one lecture per saved record, however many periods it covers", () => {
    expect(summarize([rec({ slots: ["a", "b"], present: false })]).held).toBe(1);
    expect(summarize([rec({ slots: ["a", "b"], present: true })]).attended).toBe(1);
  });
  it("computes lectures needed and safe misses", () => {
    expect(lecturesNeeded(1, 2)).toBe(2); // 3/4 = 75%
    expect(lecturesNeeded(3, 4)).toBe(0);
    expect(lecturesNeeded(1, 2, 100)).toBeNull();
    expect(lecturesCanMiss(9, 10)).toBe(2); // 9/12 = 75%
  });
  it("separates subjects", () => {
    expect(summarize([rec({}), rec({ subject: "OS", present: false })]).subjects.map(s => s.subject)).toEqual(["Advanced DBMS", "OS"]);
  });
  it("shows all subjects but counts a single Cloud lecture only for Cloud", () => {
    const summary = summarize([rec({ subject: "FCC", slots: ["a", "b", "c"] })], MCA_ATTENDANCE_SUBJECTS);
    expect(summary.subjects).toHaveLength(MCA_ATTENDANCE_SUBJECTS.length);
    expect(summary.held).toBe(1);
    expect(summary.attended).toBe(1);
    expect(summary.subjects.find(s => s.subject === "Fundamentals of Cloud Computing")).toMatchObject({ held: 1, attended: 1, percent: 100 });
    expect(summary.subjects.find(s => s.subject === "Python Programming")).toMatchObject({ held: 0, attended: 0, needed: 0 });
  });
  it("groups Cloud aliases across teachers without crediting another subject", () => {
    const summary = summarize([rec({ subject: "FCC" }), rec({ subject: "Cloud", faculty_id: "f2", present: false })]);
    expect(summary.subjects).toHaveLength(1);
    expect(summary.subjects[0]).toMatchObject({ held: 2, attended: 1, percent: 50 });
  });
  it("requires a teacher to select a subject before saving", () => {
    expect(() => requireAttendanceSubject("  ")).toThrow("Choose a lecture subject");
    expect(requireAttendanceSubject("FCC")).toBe("Fundamentals of Cloud Computing");
    expect(requireAttendanceSubject("Python Programming")).toBe("Python Programming");
  });
});
