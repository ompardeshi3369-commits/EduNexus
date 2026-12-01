import { describe, expect, it } from "vitest";
import { approvedLoginRole, matchesLoginRole } from "@/lib/login-role";
describe("Separate login roles", () => {
  it("allows students through Student login", () => expect(matchesLoginRole("student", ["student"])).toBe(true));
  it("rejects faculty through Student login", () => expect(matchesLoginRole("student", ["faculty"])).toBe(false));
  it("rejects admins through Student login", () => expect(matchesLoginRole("student", ["student", "admin"])).toBe(false));
  it("rejects students through Faculty login", () => expect(matchesLoginRole("faculty", ["student"])).toBe(false));
  it("allows faculty through Faculty login", () => expect(matchesLoginRole("faculty", ["faculty"])).toBe(true));
  it("allows admins through Admin login", () => expect(matchesLoginRole("admin", ["admin"])).toBe(true));
  it("does not treat missing approval as student", () => expect(approvedLoginRole([])).toBe(null));
});