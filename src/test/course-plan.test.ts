import { describe, expect, it } from "vitest";
import { courseLabel, sessionsConducted, todayISO } from "@/lib/course-plan";
describe("course plan rules", () => {
  it("counts only conducted sessions for that course", () => {
    const s = [{ course_id: "a", conducted: true }, { course_id: "a", conducted: false }, { course_id: "b", conducted: true }, { course_id: "a", conducted: true }];
    expect(sessionsConducted("a", s)).toBe(2);
  });
  it("labels courses like the college ERP", () => {
    expect(courseLabel({ load_type: "Theory", subject: "Advanced DBMS", year: "FY", division: "C" })).toBe("Theory · Advanced DBMS · FY-C");
  });
  it("uses the local calendar date", () => {
    expect(todayISO(new Date(2026, 10, 5, 23, 30))).toBe("2026-11-05");
  });
});
