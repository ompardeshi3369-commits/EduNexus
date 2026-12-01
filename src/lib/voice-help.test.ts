import { expect, it } from "vitest";
import { voiceErrorMessage } from "./voice-help";
it("explains a blocked microphone", () => expect(voiceErrorMessage("not-allowed")).toContain("Allow"));
it("explains a missing microphone", () => expect(voiceErrorMessage("audio-capture")).toContain("No microphone"));
