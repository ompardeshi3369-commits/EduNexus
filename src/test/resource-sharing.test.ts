import { describe, expect, it } from "vitest";
import { resourceSchema, resourceVisibleToStudent } from "@/lib/resource-sharing";
describe("resource access", () => {
  it("makes C materials accessible to C students, not another division", () => {
    expect(resourceVisibleToStudent("C", "C")).toBe(true);
    expect(resourceVisibleToStudent("C", "B")).toBe(false);
    expect(resourceVisibleToStudent("C", null)).toBe(false);
  });
  it("allows all-division materials without an assigned division", () => {
    expect(resourceVisibleToStudent("ALL", null)).toBe(true);
  });
  it("requires a subject and title before sharing", () => {
    expect(resourceSchema.safeParse({ title: "", description: "", subject: "", division: "C" }).success).toBe(false);
    expect(resourceSchema.safeParse({ title: "Cloud notes", description: "", subject: "FCC", division: "C" }).success).toBe(true);
  });
});