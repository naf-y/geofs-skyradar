import { describe, expect, it } from "vitest";
import { distanceNm, etaMinutes, remainingNm } from "./route-math";

describe("route math", () => {
  it("one degree of latitude is 60 nm", () => {
    expect(distanceNm({ lat: 0, lon: 0 }, { lat: 1, lon: 0 })).toBeCloseTo(60, 0);
  });
  it("remaining distance goes to the arrival", () => {
    expect(remainingNm({ lat: 0, lon: 0 }, [], { lat: 2, lon: 0 })).toBeCloseTo(120, 0);
  });
  it("120 nm at 240 kt is 30 minutes", () => {
    expect(etaMinutes(120, 240)).toBe(30);
  });
  it("no ETA while parked", () => {
    expect(etaMinutes(120, 10)).toBeNull();
  });
});
