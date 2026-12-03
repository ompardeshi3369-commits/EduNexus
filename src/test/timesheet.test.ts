import { describe, expect, it } from "vitest";
import { matchingPlanDates, parsePlanCsv, blankPlan, planDetailSchema } from "@/lib/timesheet";
describe("timesheet plans", () => {
  it("imports planned lectures without claiming they were conducted", () => {
    expect(parsePlanCsv('date,unit,topic,method,outcome,reading\n2026-11-30,1,"Cloud, basics",Discussion,CO1,Notes')[0]).toMatchObject({ topic: "Cloud, basics", conducted: false, unit: "1" });
  });
  it("rejects impossible dates and empty topics", () => {
    expect(planDetailSchema.safeParse({ ...blankPlan(), plan_date: "2026-02-30", topic: "Cloud" }).success).toBe(false);
    expect(() => parsePlanCsv("date,topic\n2026-11-30,")).toThrow();
  });
  it("populates only the selected course's actual timetable dates", () => {
    expect(matchingPlanDates({ subject: "Business Statistics", division: "A" }, "2026-11-30", "2026-12-06")).toEqual(["2026-11-30", "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-05"]);
  });
});