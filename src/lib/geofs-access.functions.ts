import { createServerFn } from "@tanstack/react-start";
import { geoIdSchema, radarTokenSchema } from "./geofs-identity";
import { z } from "zod";

export async function tokenHash(token: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export const createGeoAccess = createServerFn({ method: "POST" })
  .inputValidator((d) => geoIdSchema.extend({ confirmed: z.literal(true) }).parse(d))
  .handler(async ({ data }) => {
    const token = Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, "0")).join("");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: known } = await supabaseAdmin.from("radar_pilots").select("callsign").eq("geofs_id", data.geofsId).order("updated_at", { ascending: false }).limit(1).maybeSingle();
    const callsign = known?.callsign ?? `GEOFS${data.geofsId}`;
    const { data: pilot, error } = await supabaseAdmin.from("radar_access").insert({ token_hash: await tokenHash(token), geofs_id: data.geofsId, callsign }).select("pilot_id").single();
    if (error || !pilot) throw new Error("Could not create radar access. Please try again.");
    const { error: directoryError } = await supabaseAdmin.from("radar_pilots").upsert({ pilot_id: pilot.pilot_id, geofs_id: data.geofsId, callsign });
    if (directoryError) throw new Error("Could not save your public pilot identity.");
    return { token, geofsId: data.geofsId, callsign };
  });

export const restoreGeoAccess = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token: radarTokenSchema }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: pilot } = await supabaseAdmin.from("radar_access").select("geofs_id,callsign").eq("token_hash", await tokenHash(data.token)).maybeSingle();
    if (!pilot) throw new Error("Connect your GeoFS identity again.");
    return { geofsId: pilot.geofs_id, callsign: pilot.callsign };
  });