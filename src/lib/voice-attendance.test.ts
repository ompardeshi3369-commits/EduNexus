import { describe, expect, it } from "vitest";
import { matchRoll, parseVoiceCommands } from "./voice-attendance";
describe("voice attendance", () => {
  it("reads present and absent", () => expect(parseVoiceCommands("Roll number 1 present, roll number 2 absent")).toEqual([{ roll: "1", present: true }, { roll: "2", present: false }]));
  it("reads spoken words", () => expect(parseVoiceCommands("roll no three present")).toEqual([{ roll: "3", present: true }]));
  it("matches roll numbers with prefixes", () => { expect(matchRoll("MCA-07", "7")).toBe(true); expect(matchRoll("MCA-17", "7")).toBe(false); });
});
