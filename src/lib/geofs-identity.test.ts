import { describe, expect, it } from "vitest";
import { geoIdentitySchema } from "./geofs-identity";

describe("public GeoFS identity", () => {
  it("accepts the supplied GeoFS ID 1621637", () => {
    expect(geoIdentitySchema.parse({ geofsId: "1621637", callsign: "pilot" })).toEqual({ geofsId: "1621637", callsign: "PILOT" });
  });
  it("never carries private account information into public identity", () => {
    expect(geoIdentitySchema.parse({ geofsId: "1621637", callsign: "PILOT", email: "private@example.test", sessionId: "private-session", isOwner: true })).toEqual({ geofsId: "1621637", callsign: "PILOT" });
  });
  it("rejects nonnumeric IDs", () => {
    expect(geoIdentitySchema.safeParse({ geofsId: "mail@example.test", callsign: "PILOT" }).success).toBe(false);
  });
});
describe("GeoFS ID only sign-in", () => {
  it("needs only the GeoFS ID", async () => {
    const { geoIdSchema } = await import("./geofs-identity");
    expect(geoIdSchema.parse({ geofsId: "1621637" })).toEqual({ geofsId: "1621637" });
  });
});
