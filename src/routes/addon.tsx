import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { buildAddonScript } from "@/lib/addon-script";
import { getPilotAccess } from "@/lib/pilot.functions";
import { useAuth } from "@/lib/use-auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/addon")({
  head: () => ({
    meta: [
      { title: "Add SkyRadar to GeoFS" },
      { name: "description", content: "Copy the SkyRadar add-on into GeoFS to show your flight live on the radar with callsign, route and squawk." },
      { property: "og:title", content: "Add SkyRadar to GeoFS" },
      { property: "og:description", content: "Put your GeoFS flight on the live SkyRadar map in under a minute." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AddonPage,
});

function AddonPage() {
  const [script, setScript] = useState("");
  const [isOwner, setIsOwner] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const { user, ready } = useAuth();
  const access = useServerFn(getPilotAccess);
  useEffect(() => {
    if (!user) return;
    access().then((r) => {
      setIsOwner(r.isOwner);
      setScript(buildAddonScript(`${window.location.origin}/api/public/report`, r.token));
    });
  }, [user, access]);
  const isPrivatePreview = typeof window !== "undefined" && /id-preview--|lovableproject\.com|localhost/.test(window.location.host);
  const bookmarklet = script ? "javascript:" + encodeURIComponent(script) : "#";
  const copy = async (text: string, what: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(what);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="min-h-screen bg-background px-4 py-10 text-foreground">
      <div className="mx-auto max-w-3xl">
        <Link to="/" className="font-mono text-sm text-primary">← Back to radar</Link>
        <h1 className="mt-4 text-4xl font-bold">Add SkyRadar to GeoFS</h1>
        <p className="mt-2 text-muted-foreground">Your plane appears on the radar while you fly. Enter your callsign, departure and arrival airport (ICAO, like EHAM) and squawk.</p>

        {ready && !user && (
          <div className="mt-8 rounded-xl border border-primary bg-card p-6">
            <p>Sign in first — only signed-in pilots appear on the live radar.</p>
            <Link to="/auth" search={{ next: "/addon" }} className="mt-4 inline-block rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Sign in</Link>
          </div>
        )}
        {user && (
          <p className="mt-6 text-sm text-muted-foreground">
            {isOwner ? <span className="font-semibold text-gold">★ Owner account recognized. </span> : null}
            This code is personal — don't share it.{" "}
            <button onClick={() => supabase.auth.signOut()} className="text-primary hover:underline">Sign out</button>
          </p>
        )}
        {user && script && isPrivatePreview && (
          <div className="mt-6 rounded-xl border border-emergency bg-emergency/15 p-4 text-sm">
            <b className="text-emergency">This is the private preview.</b> GeoFS can't reach it, so you'd see "Connection problem". Publish the site, open the published address, sign in there and copy the code from that page.
          </div>
        )}
        {user && script && (<>
        <section className="mt-8 rounded-xl border border-border bg-card p-6">
          <h2 className="text-xl font-semibold">Option 1 — Paste into GeoFS</h2>
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
            <li>Open GeoFS and spawn your aircraft.</li>
            <li>Press <kbd className="rounded bg-muted px-1 font-mono">F12</kbd> (or Ctrl+Shift+J) and open the <b>Console</b> tab.</li>
            <li>Paste the code below and press Enter. A SkyRadar panel appears top-right. Fill it in and hit START.</li>
          </ol>
          <button onClick={() => copy(script, "code")} className="mt-4 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
            {copied === "code" ? "Copied!" : "Copy add-on code"}
          </button>
          <pre className="mt-4 max-h-56 overflow-auto rounded-md bg-muted p-3 font-mono text-[11px] text-muted-foreground">{script}</pre>
        </section>

        <section className="mt-6 rounded-xl border border-border bg-card p-6">
          <h2 className="text-xl font-semibold">Option 2 — One-click bookmark</h2>
          <p className="mt-2 text-sm text-muted-foreground">Drag this button to your bookmarks bar, then click the bookmark while GeoFS is open.</p>
          <a href={bookmarklet} onClick={(e) => e.preventDefault()} className="mt-4 inline-block rounded-md border border-primary px-4 py-2 text-sm font-semibold text-primary">✈ SkyRadar</a>
        </section>

        </>)}

        <section className="mt-6 rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
          <h2 className="text-xl font-semibold text-foreground">Squawk codes</h2>
          <p className="mt-2">Squawk up to 4 digits. Emergency codes make your plane flash red with a ⚠ next to your callsign:</p>
          <ul className="mt-2 font-mono">
            <li><b className="text-emergency">7500</b> Hijack</li>
            <li><b className="text-emergency">7600</b> Radio failure</li>
            <li><b className="text-emergency">7700</b> General emergency</li>
          </ul>
          <p className="mt-2">The owner's callsign shows in gold and can squawk up to 8 digits. Use the ACARS box in the panel to send short messages that show up on the radar.</p>
        </section>
      </div>
    </div>
  );
}
