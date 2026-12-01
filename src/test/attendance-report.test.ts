import { describe, expect, it } from "vitest";
import { studentsBelowRequirement } from "@/lib/attendance-report";
import { marksTotals, parseMark } from "@/lib/marks";

const rec = (roll_no: string, present: boolean, class_title = "Div A") => ({ roll_no, present, class_title });

describe("attendance report", () => {
  it("lists only students below 75% per division", () => {
    const records = [rec("MC2628001", true), rec("MC2628001", true), rec("MC2628001", true), rec("MC2628001", false),
      rec("MC2628002", true), rec("MC2628002", false), rec("MC2628002", false), rec("MC2628002", false), rec("MC2628135", false, "Div C")];
    const report = studentsBelowRequirement(records);
    expect(report.map(r => r.classTitle)).toEqual(["Div A", "Div C"]);
    expect(report[0]!.rows.map(r => r.rollNo)).toEqual(["MC2628002"]);
    expect(report[0]!.rows[0]!).toMatchObject({ percent: 25, needed: 8 });
    expect(report[1]!.rows[0]!.percent).toBe(0);
  });
});

describe("marks", () => {
  it("rejects marks above maximum and accepts blank", () => {
    expect(parseMark("26", 25)).toEqual({ ok: false, error: "Max 25" });
    expect(parseMark("", 25)).toEqual({ ok: true, value: null });
    expect(parseMark("AB", 25)).toEqual({ ok: true, value: 0 });
    expect(parseMark("12.5", 25)).toEqual({ ok: true, value: 12.5 });
    expect(parseMark("-1", 25).ok).toBe(false);
  });
  it("totals only entered marks", () => {
    expect(marksTotals([{ subject: "A", test_name: "T1", max_marks: 25, marks: 20, faculty_name: "" }, { subject: "B", test_name: "T1", max_marks: 25, marks: null, faculty_name: "" }]))
      .toEqual({ scored: 20, max: 25, percent: 80, count: 1 });
  });
});
