import { createFileRoute } from "@tanstack/react-router";
import { emailIsOwner } from "@/lib/owner";
import { isValidSquawk, normalizeIcao } from "@/lib/flight-rules";
import { tokenHash } from "@/lib/geofs-access.functions";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "content-type": "application/json" } });

const num = (v: unknown, min: number, max: number) =>
  typeof v === "number" && Number.isFinite(v) && v >= min && v <= max ? v : null;
const str = (v: unknown, max: number) =>
  typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null;

function parseRoute(v: unknown) {
  if (!Array.isArray(v)) return null;
  const out = v.slice(0, 60).flatMap((w) => {
    if (!w || typeof w !== "object") return [];
    const r = w as Record<string, unknown>;
    const lat = num(r["lat"], -90, 90), lon = num(r["lon"], -180, 180);
    return lat === null || lon === null ? [] : [{ id: str(r["id"], 12) ?? "", lat, lon }];
  });
  return out.length ? out : null;
}

function nm(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 3440.065 * 2 * Math.asin(Math.sqrt(h));
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function saveHistory(db: any, userId: string, pilotId: string) {
  const { data: f } = await db.from("flights").select("callsign,aircraft,departure,arrival").eq("pilot_id", pilotId).maybeSingle();
  if (!f) return;
  const { data: pos } = await db.from("flight_positions").select("lat,lon,altitude,recorded_at").eq("pilot_id", pilotId).order("recorded_at").limit(20000);
  const list = (pos ?? []) as { lat: number; lon: number; altitude: number | null; recorded_at: string }[];
  let dist = 0, maxAlt = 0;
  list.forEach((p, i) => { const prev = list[i - 1]; if (prev) dist += nm(prev, p); maxAlt = Math.max(maxAlt, p.altitude ?? 0); });
  await db.from("flight_history").insert({ user_id: userId, callsign: f.callsign, aircraft: f.aircraft, departure: f.departure, arrival: f.arrival, distance_nm: Math.round(dist), max_altitude: Math.round(maxAlt), started_at: list[0]?.recorded_at ?? new Date().toISOString() });
}

export const Route = createFileRoute("/api/public/report")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      POST: async ({ request }) => {
        let b: Partial<Record<"token" | "callsign" | "lat" | "lon" | "squawk" | "leaving" | "aircraft" | "airline" | "altitude" | "heading" | "pitch" | "roll" | "gearPosition" | "speed" | "departure" | "arrival" | "acars" | "acarsDelete" | "route", unknown>>;
        try {
          b = await request.json();
        } catch {
          return json({ error: "Invalid JSON" }, 400);
        }
        if (!b || typeof b !== "object" || Array.isArray(b)) return json({ error: "Invalid report" }, 400);
        const token = str(b.token, 100);
        if (!token) return json({ error: "Sign in on the radar website and copy your personal add-on code" }, 401);
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: tok } = await supabaseAdmin.from("pilot_tokens").select("user_id").eq("token", token).maybeSingle();
        const { data: geoPilot } = tok ? { data: null } : await supabaseAdmin.from("radar_access").select("pilot_id,geofs_id,callsign").eq("token_hash", await tokenHash(token)).maybeSingle();
        if (!tok) return json({ error: geoPilot ? "GeoFS-ID codes are retired. Sign in with email on the website and copy your new add-on code" : "Add-on code expired. Copy a fresh one from the website" }, 401);
        const pilotId = tok?.user_id ?? geoPilot?.pilot_id;
        const { data: profile } = tok ? await supabaseAdmin.from("pilot_profiles").select("callsign,geofs_id").eq("user_id", tok.user_id).maybeSingle() : { data: null };
        const callsign = str(b.callsign, 24)?.toUpperCase() ?? geoPilot?.callsign ?? profile?.callsign ?? null;
        const lat = num(b.lat, -90, 90);
        const lon = num(b.lon, -180, 180);
        if (!pilotId || !callsign || lat === null || lon === null)
          return json({ error: "pilotId, callsign, lat, lon required" }, 400);

        const isOwner = tok ? emailIsOwner((await supabaseAdmin.auth.admin.getUserById(tok.user_id)).data.user?.email) : false;
        const squawk = typeof b.squawk === "string" ? b.squawk.trim() : "";
        if (!isValidSquawk(squawk, isOwner))
          return json({ error: isOwner ? "Squawk must be 0-8 digits" : "Squawk must be 0-4 digits" }, 400);

        if (b.leaving === true) {
          if (tok) await saveHistory(supabaseAdmin, tok.user_id, pilotId);
          await supabaseAdmin.from("flights").delete().eq("pilot_id", pilotId);
          await supabaseAdmin.from("flight_positions").delete().eq("pilot_id", pilotId);
          await supabaseAdmin.from("acars_messages").delete().eq("pilot_id", pilotId);
          return json({ ok: true });
        }
        const { data: previous } = await supabaseAdmin.from("flights").select("updated_at").eq("pilot_id", pilotId).maybeSingle();
        if (!previous || Date.now() - new Date(previous.updated_at).getTime() > 60000) {
          // Trail is kept until the pilot presses STOP; only old ACARS is cleared.
          await supabaseAdmin.from("acars_messages").delete().eq("pilot_id", pilotId);
        }
        if (geoPilot && callsign !== geoPilot.callsign) {
          await supabaseAdmin.from("radar_access").update({ callsign }).eq("pilot_id", pilotId);
          await supabaseAdmin.from("radar_pilots").update({ callsign, updated_at: new Date().toISOString() }).eq("pilot_id", pilotId);
        }
        const { error } = await supabaseAdmin.from("flights").upsert({
          pilot_id: pilotId,
          geofs_id: geoPilot?.geofs_id ?? profile?.geofs_id ?? null,
          route: parseRoute(b.route),
          callsign,
          aircraft: str(b.aircraft, 60),
          airline: str(b.airline, 24),
          lat,
          lon,
          altitude: num(b.altitude, -2000, 200000) ?? 0,
          heading: num(b.heading, -720, 720) ?? 0,
          pitch: num(b.pitch, -180, 180) ?? 0,
          roll: num(b.roll, -180, 180) ?? 0,
          gear_position: num(b.gearPosition, 0, 1),
          speed: num(b.speed, 0, 5000) ?? 0,
          squawk: squawk || "0000",
          departure: normalizeIcao(b.departure),
          arrival: normalizeIcao(b.arrival),
          is_owner: isOwner,
          updated_at: new Date().toISOString(),
        });
        if (error) {
          console.error(error);
          return json({ error: "Could not save position" }, 500);
        }
        const { error: trailError } = await supabaseAdmin.from("flight_positions").insert({ pilot_id: pilotId, lat, lon, altitude: num(b.altitude, -2000, 200000) });
        if (trailError) return json({ error: "Position saved, but flight trail could not be saved" }, 500);
        await supabaseAdmin.from("flight_positions").delete().eq("pilot_id", pilotId).lt("recorded_at", new Date(Date.now() - 12 * 3600000).toISOString());
        const acars = str(b.acars, 200);
        let acarsId: string | null = null;
        if (acars) {
          const { data: msg, error: aErr } = await supabaseAdmin.from("acars_messages").insert({ pilot_id: pilotId, callsign, message: acars }).select("id").single();
          if (aErr || !msg) return json({ error: "Could not send ACARS" }, 500);
          acarsId = String(msg.id);
        }
        const del = str(b.acarsDelete, 60);
        if (del) await supabaseAdmin.from("acars_messages").delete().eq("pilot_id", pilotId).eq("id", del);
        const { data: w } = await supabaseAdmin.from("flight_watchers").select("pilot_id").gt("seen_at", new Date(Date.now() - 30000).toISOString()).limit(5000);
        const counts = new Map<string, number>();
        for (const r of w ?? []) counts.set(r.pilot_id, (counts.get(r.pilot_id) ?? 0) + 1);
        const watchers = counts.get(pilotId) ?? 0;
        const rank = watchers >= 2 ? 1 + [...counts.values()].filter((n) => n > watchers).length : null;
        return json({ ok: true, owner: isOwner, acars: !!acars, acarsId, acarsDeleted: !!del, watchers, rank });
      },
    },
  },
});
