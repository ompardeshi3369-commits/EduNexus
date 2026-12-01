import { describe, expect, it } from "vitest";
import { mergeStudents, parseSpreadsheetText, parseStudentRows, saveSession, type AttendanceSession } from "@/lib/attendance";

describe("Faculty roster entry", () => {
  it("imports Excel cell rows with roll numbers and names", () => {
    expect(parseStudentRows([["Roll No", "Name"], ["001", "Asha Patil"]])).toEqual([{ rollNo: "001", name: "Asha Patil", sample: false }]);
  });
  it("imports pasted spreadsheet rows", () => {
    expect(parseSpreadsheetText("Roll No\tName\n002\tNeha Shah")[0]?.rollNo).toBe("002");
  });
  it("imports quoted CSV names", () => {
    expect(parseSpreadsheetText('Roll No,Name\n003,"Shah, Neha"')[0]?.name).toBe("Shah, Neha");
  });
  it("rejects incomplete students", () => {
    expect(() => parseStudentRows([["Roll No", "Name"], ["004", ""]])).toThrow("both roll number and name");
  });
  it("rejects duplicate roll numbers when adding students", () => {
    expect(() => mergeStudents([{ id: "1", rollNo: "005", name: "Asha" }], [{ id: "2", rollNo: "005", name: "Neha" }])).toThrow("already exists");
  });
});
describe("Saved class attendance", () => {
  const record: AttendanceSession = { id: "session1", classId: "class1", date: "2026-11-04", slots: ["09:00–10:00"], students: [{ id: "student1", rollNo: "001", name: "Asha" }], presentIds: ["student1"], savedAt: "2026-11-04T10:00:00Z" };
  it("retains marked students and date in saved attendance", () => {
    expect(saveSession({ classes: [], sessions: [] }, record).sessions[0]).toEqual(record);
  });
  it("prevents overlapping periods for the same class", () => {
    expect(() => saveSession({ classes: [], sessions: [record] }, { ...record, id: "session2" })).toThrow("already exists");
  });
  it("allows editing the original attendance record", () => {
    expect(saveSession({ classes: [], sessions: [record] }, { ...record, presentIds: [] }).sessions).toEqual([{ ...record, presentIds: [] }]);
  });
});