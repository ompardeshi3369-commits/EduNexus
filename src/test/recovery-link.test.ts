import { describe, expect, it } from "vitest";
import { readRecoveryLink } from "@/lib/recovery-link";

describe("password recovery links", () => {
  it("accepts a recovery link", () => {
    expect(readRecoveryLink("#access_token=x&type=recovery", "")).toBe("recovery");
  });
  it("does not treat a normal sign-in as recovery", () => {
    expect(readRecoveryLink("#access_token=x&type=signup", "")).toBe("none");
  });
  it("rejects an expired link", () => {
    expect(readRecoveryLink("#error=access_denied&error_code=otp_expired&type=recovery", "")).toBe("invalid");
  });
});