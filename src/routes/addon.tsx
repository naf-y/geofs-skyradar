import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { buildAddonScript } from "@/lib/addon-script";
import { createGeoAccess, restoreGeoAccess } from "@/lib/geofs-access.functions";
import { geoIdentitySchema, identityReaderScript } from "@/lib/geofs-identity";
import { Button } from "@/components/ui/button";
import logo from "@/assets/skyradar-logo.png.asset.json";

export const Route = createFileRoute("/addon")({
  head: () => ({ meta: [
    { title: "Connect GeoFS — SkyRadar" },
    { name: "description", content: "Connect your public GeoFS ID to SkyRadar without email and share your live flight." },
    { property: "og:title", content: "Connect GeoFS — SkyRadar" },
    { property: "og:description", content: "Connect your GeoFS pilot identity and get your personal radar add-on." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }), component: AddonPage,
});

function AddonPage() {
  const create = useServerFn(createGeoAccess);
  const restore = useServerFn(restoreGeoAccess);
  const [geofsId, setId] = useState("");
  const [callsign, setCallsign] = useState("");
  const [publicIdentity, setPublicIdentity] = useState("");
  const [step, setStep] = useState<"identity" | "confirm" | "code">("identity");
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState("");
  useEffect(() => {
    const saved = localStorage.getItem("skyradar_access");
    if (!saved) return;
    restore({ data: { token: saved } }).then((p) => { setToken(saved); setId(p.geofsId); setCallsign(p.callsign); setStep("code"); }).catch(() => localStorage.removeItem("skyradar_access"));
  }, [restore]);
  const copy = async (text: string, name: string) => {
    try { await navigator.clipboard.writeText(text); setCopied(name); } catch { setError("Copy the code directly from the box below."); }
  };
  const next = () => {
    setError("");
    try {
      const p = geoIdentitySchema.parse(publicIdentity.trim() ? JSON.parse(publicIdentity) : { geofsId, callsign });
      setId(p.geofsId); setCallsign(p.callsign); setStep("confirm");
    } catch { setError("Enter a numeric GeoFS ID and callsign, or paste the public identity copied from GeoFS."); }
  };
  const confirm = async () => {
    setBusy(true); setError("");
    try { const p = await create({ data: { geofsId, callsign, confirmed: true } }); setToken(p.token); localStorage.setItem("skyradar_access", p.token); setStep("code"); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not connect."); }
    finally { setBusy(false); }
  };
  const script = token ? buildAddonScript("https://test353434231.lovable.app/api/public/report", token, { geofsId, callsign }) : "";
  const input = "w-full rounded-md border border-input bg-muted px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring";
  return <main className="min-h-screen bg-background px-4 py-10 text-foreground"><div className="mx-auto max-w-3xl">
    <Link to="/" className="text-sm text-primary">← Back to radar</Link>
    <div className="mt-6 flex items-center gap-3"><img src={logo.url} alt="SkyRadar" className="h-14 w-14" /><h1 className="text-3xl font-bold">Connect GeoFS</h1></div>
    {step === "identity" && <section className="mt-8 space-y-4">
      <h2 className="text-xl font-semibold">1 · Your public pilot identity</h2>
      <label className="block space-y-1 text-sm"><span>GeoFS ID</span><input aria-label="GeoFS ID" inputMode="numeric" maxLength={12} value={geofsId} onChange={(e) => setId(e.target.value)} className={input} /></label>
      <label className="block space-y-1 text-sm"><span>GeoFS callsign</span><input aria-label="GeoFS callsign" maxLength={24} value={callsign} onChange={(e) => setCallsign(e.target.value)} className={input} /></label>
      <details className="border-y border-border py-4"><summary className="cursor-pointer text-sm text-primary">Copy ID and callsign from GeoFS</summary>
        <p className="mt-3 text-sm text-muted-foreground">Paste this into the GeoFS console. It reads only your public ID and callsign.</p>
        <Button variant="outline" className="mt-3" onClick={() => copy(identityReaderScript, "identity")}>{copied === "identity" ? "Copied" : "Copy identity reader"}</Button>
        <pre className="mt-3 max-h-32 overflow-auto rounded-md bg-muted p-3 text-xs">{identityReaderScript}</pre>
        <textarea aria-label="Public identity from GeoFS" placeholder="Paste the public identity here" maxLength={500} value={publicIdentity} onChange={(e) => setPublicIdentity(e.target.value)} className={input + " mt-3"} />
      </details>
      <Button onClick={next}>Continue</Button>
    </section>}
    {step === "confirm" && <section className="mt-8 space-y-4"><h2 className="text-2xl font-bold">2 · Are you {callsign}?</h2><p className="font-mono text-primary">GeoFS ID {geofsId}</p>
      <p className="text-sm text-muted-foreground">Your ID and callsign will be public, including when offline. No email is requested. This is a self-reported identity, not a verified GeoFS account.</p>
      <div className="flex gap-3"><Button disabled={busy} onClick={confirm}>{busy ? "Connecting…" : "Yes, that’s me"}</Button><Button variant="outline" onClick={() => setStep("identity")}>Go back</Button></div></section>}
    {step === "code" && <section className="mt-8 space-y-4"><h2 className="text-xl font-semibold">{callsign} · GeoFS {geofsId}</h2>
      <p className="text-sm text-muted-foreground">Keep this personal code private. Paste it into the GeoFS console after spawning, then press START.</p>
      <Button onClick={() => copy(script, "addon")}>{copied === "addon" ? "Copied" : "Copy add-on code"}</Button>
      <pre className="max-h-64 overflow-auto rounded-md bg-muted p-3 font-mono text-xs">{script}</pre>
      <Button variant="outline" onClick={() => { localStorage.removeItem("skyradar_access"); setToken(""); setStep("identity"); }}>Use another GeoFS ID</Button>
    </section>}
    {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
  </div></main>;
}