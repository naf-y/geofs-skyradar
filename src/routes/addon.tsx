import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { buildAddonScript } from "@/lib/addon-script";
import { getPilotAccess } from "@/lib/pilot.functions";
import { useAuth } from "@/lib/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/addon")({
  head: () => ({ meta: [
    { title: "Connect GeoFS — SkyRadar" },
    { name: "description", content: "Sign in to SkyRadar, get your personal GeoFS add-on and see your recent flights." },
    { property: "og:title", content: "Connect GeoFS — SkyRadar" },
    { property: "og:description", content: "Get your personal SkyRadar add-on for GeoFS and manage your pilot account." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }), component: AddonPage,
});

type History = { id: string; callsign: string; departure: string | null; arrival: string | null; distance_nm: number; max_altitude: number; ended_at: string };

function AddonPage() {
  const { user, ready } = useAuth();
  const access = useServerFn(getPilotAccess);
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [profile, setProfile] = useState({ display_name: "", callsign: "", geofs_id: "" });
  const [saved, setSaved] = useState("");
  const [history, setHistory] = useState<History[]>([]);

  useEffect(() => {
    if (!user) return;
    access().then((r) => setToken(r.token)).catch(() => setError("Could not load your add-on code."));
    supabase.from("pilot_profiles").select("display_name,callsign,geofs_id").eq("user_id", user.id).maybeSingle().then(({ data }) => {
      if (data) setProfile({ display_name: data.display_name ?? "", callsign: data.callsign ?? "", geofs_id: data.geofs_id ?? "" });
    });
    supabase.from("flight_history").select("id,callsign,departure,arrival,distance_nm,max_altitude,ended_at").order("ended_at", { ascending: false }).limit(20).then(({ data }) => setHistory(data ?? []));
  }, [user, access]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault(); setSaved("");
    if (!user) return;
    const geofs = profile.geofs_id.trim();
    if (geofs && !/^[1-9]\d{0,11}$/.test(geofs)) return setSaved("GeoFS ID must be numbers only.");
    const { error } = await supabase.from("pilot_profiles").upsert({ user_id: user.id, display_name: profile.display_name.trim().slice(0, 40) || null, callsign: profile.callsign.trim().toUpperCase().slice(0, 24) || null, geofs_id: geofs || null, updated_at: new Date().toISOString() });
    setSaved(error ? "Could not save." : "Saved.");
  };
  const removeFlight = async (id: string) => { await supabase.from("flight_history").delete().eq("id", id); setHistory((h) => h.filter((x) => x.id !== id)); };

  const script = token ? buildAddonScript("https://geofs-skyradar.lovable.app/api/public/report", token) : "";
  const input = "w-full rounded-md border border-input bg-muted px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring";
  return <main className="min-h-screen bg-background px-4 py-10 text-foreground"><div className="mx-auto max-w-3xl">
    <Link to="/" className="text-sm text-primary">← Back to radar</Link>
    <h1 className="mt-6 text-3xl font-bold">Connect GeoFS</h1>
    {ready && !user && <section className="mt-8 space-y-3">
      <p className="text-sm text-muted-foreground">Sign in with your email and password to get your personal add-on. This keeps others from flying under your name.</p>
      <Link to="/auth" search={{ next: "/addon" }} className="inline-block rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Sign in / Sign up</Link>
    </section>}
    {user && <>
      <section className="mt-8 space-y-4">
        <h2 className="text-xl font-semibold">Your add-on</h2>
        <p className="text-sm text-muted-foreground">Keep this code private. Paste it into the GeoFS console after spawning, then press START. Your trail stays on the radar after landing until you press STOP.</p>
        <Button disabled={!script} onClick={async () => { try { await navigator.clipboard.writeText(script); setCopied(true); } catch { setError("Copy the code from the box below."); } }}>{copied ? "Copied" : "Copy add-on code"}</Button>
        {script && <pre className="max-h-48 overflow-auto rounded-md bg-muted p-3 font-mono text-xs">{script}</pre>}
      </section>
      <form onSubmit={saveProfile} className="mt-10 space-y-3">
        <h2 className="text-xl font-semibold">Your account</h2>
        <label className="block text-sm">Display name<input value={profile.display_name} maxLength={40} onChange={(e) => setProfile({ ...profile, display_name: e.target.value })} className={input} /></label>
        <label className="block text-sm">Default callsign<input value={profile.callsign} maxLength={24} onChange={(e) => setProfile({ ...profile, callsign: e.target.value.toUpperCase() })} className={input + " font-mono"} /></label>
        <label className="block text-sm">GeoFS ID (shown on your flight)<input inputMode="numeric" value={profile.geofs_id} maxLength={12} onChange={(e) => setProfile({ ...profile, geofs_id: e.target.value })} className={input} /></label>
        <div className="flex items-center gap-3"><Button type="submit">Save</Button><span className="text-sm text-muted-foreground">{saved}</span><Button type="button" variant="outline" className="ml-auto" onClick={() => supabase.auth.signOut()}>Sign out</Button></div>
      </form>
      <section className="mt-10">
        <h2 className="text-xl font-semibold">Recent flights</h2>
        {history.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Flights appear here after you press STOP in GeoFS.</p> : history.map((h) => (
          <div key={h.id} className="flex items-center justify-between border-b border-border py-2 font-mono text-sm">
            <span><b className="text-primary">{h.callsign}</b> {h.departure || "----"} → {h.arrival || "----"}</span>
            <span className="text-xs text-muted-foreground">{h.distance_nm} nm · FL{Math.round(h.max_altitude / 100)} · {new Date(h.ended_at).toLocaleDateString()} <button onClick={() => removeFlight(h.id)} className="ml-2 text-destructive">✕</button></span>
          </div>
        ))}
      </section>
    </>}
    {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
  </div></main>;
}
