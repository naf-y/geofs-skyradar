import { describe, expect, it } from "vitest";
import { aircraftSymbol } from "./aircraft-symbols";

describe("aircraft symbol mapping", () => {
  it.each([
    ["Antonov AN-225", 1],
    ["Airbus A380-800", 2],
    ["Boeing 747-8F", 3],
    ["Boeing 777-300ER", 4],
    ["Boeing KC-135", 5],
    ["Airbus A340-600", 5],
    ["Airbus A300-600", 6],
    ["McDonnell Douglas MD-11", 7],
    ["Airbus Beluga XL", 8],
    ["Boeing 757-200", 9],
    ["Boeing 737 MAX 8", 10],
    ["BAE 146-300", 11],
    ["Bombardier CRJ-900", 12],
    ["Airbus A321neo", 13],
    ["ATR 72-600", 14],
    ["Lockheed C-130 Hercules", 14],
    ["Airbus A400M Atlas", 14],
    ["De Havilland Dash 7", 14],
    ["Gulfstream G650", 15],
    ["Cessna 172", 16],
    ["F-16 Fighting Falcon", 17],
    ["Concorde", 18],
  ])("uses the requested symbol for %s", (aircraft, expected) => {
    expect(aircraftSymbol(aircraft).index).toBe(expected);
  });

  it("makes widebodies larger than narrowbodies", () => {
    expect(aircraftSymbol("Boeing 777-300ER").scale).toBe(1.5);
    expect(aircraftSymbol("Boeing 737-800").scale).toBe(1);
    expect(aircraftSymbol("Antonov AN-225").scale).toBe(1.5);
  });

  it("makes the IL-76 symbol 1.5 times larger without enlarging the BAE 146", () => {
    expect(aircraftSymbol("Ilyushin IL-76").scale).toBe(1.5);
    expect(aircraftSymbol("BAE 146").scale).toBe(1);
  });
});
