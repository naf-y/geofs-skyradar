import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { deleteTag, saveTag } from "@/lib/tags.functions";
import { getPilotAccess } from "@/lib/pilot.functions";
import { useAuth } from "@/lib/use-auth";
import { usePilotDirectory, useTags } from "@/lib/use-live-data";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/owner")({
  head: () => ({
    meta: [
      { title: "Owner Panel — SkyRadar" },
      { name: "description", content: "Give special colored tags to callsigns on the SkyRadar map." },
      { property: "og:title", content: "Owner Panel — SkyRadar" },
      { property: "og:description", content: "Manage special callsign tags and colors on SkyRadar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OwnerPage,
});

function OwnerPage() {
  const { user, ready } = useAuth();
  const [isOwner, setIsOwner] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [callsign, setCallsign] = useState("");
  const [color, setColor] = useState("#a855f7");
  const [label, setLabel] = useState("");
  const { tags, reload } = useTags();
  const pilots = usePilotDirectory();
  const [pilotQuery, setPilotQuery] = useState("");
  const access = useServerFn(getPilotAccess);
  const save = useServerFn(saveTag);
  const remove = useServerFn(deleteTag);

  useEffect(() => {
    if (user) access().then((r) => setIsOwner(r.isOwner)).catch(() => setIsOwner(false));
  }, [user, access]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await save({ data: { callsign, color, label } });
      setCallsign(""); setLabel("");
      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    }
  };

  const input = "w-full rounded-md border border-input bg-muted px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring";

  return (
    <div className="min-h-screen bg-background px-4 py-10 text-foreground">
      <div className="mx-auto max-w-xl">
        <Link to="/" className="font-mono text-sm text-primary">← Back to radar</Link>
        <h1 className="mt-4 text-4xl font-bold">Owner panel</h1>
        {ready && !user && (
          <div className="mt-6 rounded-xl border border-border bg-card p-6">
            <p className="text-sm text-muted-foreground">Sign in with the owner account to manage tags.</p>
            <Link to="/auth" search={{ next: "/owner" }} className="mt-4 inline-block rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Sign in</Link>
          </div>
        )}
        {user && isOwner === false && <p className="mt-6 text-muted-foreground">This account is not the owner.</p>}
        {user && isOwner && (
          <>
            <section className="mt-6 border-y border-border py-4">
              <h2 className="text-lg font-semibold">Public GeoFS pilot directory</h2>
              <p className="mt-1 text-xs text-muted-foreground">Self-reported IDs and callsigns · includes offline pilots</p>
              <input aria-label="Find public GeoFS pilot" placeholder="GeoFS ID or callsign" value={pilotQuery} onChange={(e) => setPilotQuery(e.target.value)} className={input + " mt-3"} />
              <div className="mt-3 max-h-64 overflow-auto">
                {pilots.filter((p) => p.geofs_id.includes(pilotQuery.trim()) || p.callsign.includes(pilotQuery.toUpperCase())).map((p) => <Button key={p.pilot_id} variant="ghost" onClick={() => setCallsign(p.callsign)} className="flex h-auto w-full justify-between py-2"><span className="truncate font-mono">{p.callsign}</span><span className="text-xs text-muted-foreground">{p.geofs_id}</span></Button>)}
                {!pilots.length && <p className="text-sm text-muted-foreground">No public pilot identities shared yet.</p>}
              </div>
            </section>
            <form onSubmit={add} className="mt-6 space-y-3 rounded-xl border border-border bg-card p-6">
              <h2 className="text-lg font-semibold">Give a callsign a special tag</h2>
              <input placeholder="Callsign (e.g. STREAMER1)" value={callsign} onChange={(e) => setCallsign(e.target.value.toUpperCase())} className={input + " font-mono"} />
              <input placeholder="Label (optional, e.g. LIVE on Twitch)" value={label} onChange={(e) => setLabel(e.target.value)} className={input} />
              <label className="flex items-center gap-3 text-sm">Plane color <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-9 w-16 cursor-pointer rounded border border-input bg-transparent" /></label>
              <button className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Save tag</button>
              {error && <p className="text-sm text-destructive">{error}</p>}
            </form>
            <div className="mt-6 rounded-xl border border-border bg-card p-6">
              <h2 className="mb-3 text-lg font-semibold">Current tags</h2>
              {Object.values(tags).length === 0 && <p className="text-sm text-muted-foreground">No tags yet.</p>}
              {Object.values(tags).map((t) => (
                <div key={t.callsign} className="flex items-center justify-between border-b border-border py-2 last:border-0">
                  <span className="font-mono font-bold" style={{ color: t.color }}>✈ {t.callsign} <span className="font-sans text-xs font-normal text-muted-foreground">{t.label}</span></span>
                  <button onClick={async () => { await remove({ data: { callsign: t.callsign } }); reload(); }} className="text-xs text-destructive hover:underline">Remove</button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
