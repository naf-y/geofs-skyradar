import { describe, expect, it } from "vitest";
import { signInError } from "./auth-errors";
describe("sign-in failure handling", () => {
  it("provides a password setup path for a Google-only account", () => {
    expect(signInError("invalid_credentials")).toContain("Set / reset password");
  });
});