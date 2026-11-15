import { describe, expect, it } from "vitest";
import { emergencyLabel, isLive, isValidSquawk, normalizeIcao } from "./flight-rules";

describe("squawk rules", () => {
  it("normal pilots get up to 4 digits", () => {
    expect(isValidSquawk("7700", false)).toBe(true);
    expect(isValidSquawk("", false)).toBe(true);
    expect(isValidSquawk("12345", false)).toBe(false);
  });
  it("owner gets up to 8 digits", () => {
    expect(isValidSquawk("12345678", true)).toBe(true);
    expect(isValidSquawk("123456789", true)).toBe(false);
  });
  it("rejects letters", () => expect(isValidSquawk("77a0", true)).toBe(false));
  it("7500, 7600, 7700 are emergencies", () => {
    expect(emergencyLabel("7500")).toBe("Hijack");
    expect(emergencyLabel("7600")).toBe("Radio failure");
    expect(emergencyLabel("7700")).toBe("General emergency");
    expect(emergencyLabel("2000")).toBeNull();
  });
});

describe("airports and freshness", () => {
  it("ICAO codes are 4 characters", () => {
    expect(normalizeIcao(" eham ")).toBe("EHAM");
    expect(normalizeIcao("AMS")).toBeNull();
  });
  it("flights go stale after 60s", () => {
    const now = Date.now();
    expect(isLive(new Date(now - 30_000).toISOString(), now)).toBe(true);
    expect(isLive(new Date(now - 61_000).toISOString(), now)).toBe(false);
  });
});
