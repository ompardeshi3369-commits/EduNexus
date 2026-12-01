import { describe, expect, it } from "vitest";
import { canManageStaff, canRemoveAdmin } from "@/lib/admin-rules";
describe("Staff access", () => {
  it("allows admins to manage staff", () => expect(canManageStaff(["admin"])).toBe(true));
  it("denies faculty management access", () => expect(canManageStaff(["faculty"])).toBe(false));
  it("denies student management access", () => expect(canManageStaff(["student"])).toBe(false));
  it("preserves the last admin", () => expect(canRemoveAdmin(1, true)).toBe(false));
  it("allows removing an additional admin", () => expect(canRemoveAdmin(2, true)).toBe(true));
});