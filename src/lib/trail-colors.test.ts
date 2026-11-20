import { describe, expect, it } from "vitest";
import { altitudeToken, coloredSegments } from "./trail-colors";

describe("requested altitude colors", () => {
  it("uses yellow-green below 2000 ft", () => { expect(altitudeToken(0)).toBe("--trail-low"); expect(altitudeToken(1999)).toBe("--trail-low"); });
  it("uses green from 2000 to below 10000 ft", () => { expect(altitudeToken(2000)).toBe("--trail-green"); expect(altitudeToken(9999)).toBe("--trail-green"); });
  it("uses green-blue from 10000 to below 15000 ft", () => { expect(altitudeToken(10000)).toBe("--trail-teal"); expect(altitudeToken(14999)).toBe("--trail-teal"); });
  it("uses blue from 15000 to below 20000 ft", () => { expect(altitudeToken(15000)).toBe("--trail-blue"); expect(altitudeToken(19999)).toBe("--trail-blue"); });
  it("uses dark blue from 20000 to below 35000 ft", () => { expect(altitudeToken(20000)).toBe("--trail-high"); expect(altitudeToken(34999)).toBe("--trail-high"); });
  it("uses red from 35000 to below 43000 ft", () => { expect(altitudeToken(35000)).toBe("--trail-red"); expect(altitudeToken(42999)).toBe("--trail-red"); });
  it("uses purple at 43000 ft and above", () => { expect(altitudeToken(43000)).toBe("--trail-purple"); expect(altitudeToken(100000)).toBe("--trail-purple"); });
  it("does not invent altitude for old trail points", () => { expect(altitudeToken(null)).toBe("--muted-foreground"); });
  it("splits the trail at color changes and the date line", () => {
    expect(coloredSegments([{lat:0,lon:178,altitude:0},{lat:0,lon:179,altitude:10000},{lat:0,lon:-179,altitude:15000},{lat:0,lon:-178,altitude:20000}])).toEqual([
      {token:"--trail-low",points:[[0,178],[0,179]]}, {token:"--trail-blue",points:[[0,-179],[0,-178]]},
    ]);
  });
});