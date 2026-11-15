import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { deleteTag, saveTag, verifyOwner } from "@/lib/tags.functions";
import { useTags } from "@/lib/use-live-data";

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
  const [key, setKey] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [callsign, setCallsign] = useState("");
  const [color, setColor] = useState("#a855f7");
  const [label, setLabel] = useState("");
  const { tags, reload } = useTags();
  const verify = useServerFn(verifyOwner);
  const save = useServerFn(saveTag);
  const remove = useServerFn(deleteTag);

  useEffect(() => {
    const k = sessionStorage.getItem("skyradar_owner");
    if (k) verify({ data: { key: k } }).then(() => { setKey(k); setUnlocked(true); }).catch(() => sessionStorage.removeItem("skyradar_owner"));
  }, [verify]);

  const unlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await verify({ data: { key } });
      sessionStorage.setItem("skyradar_owner", key);
      setUnlocked(true);
    } catch {
      setError("That owner key is not right.");
    }
  };

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await save({ data: { key, callsign, color, label } });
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
        {!unlocked ? (
          <form onSubmit={unlock} className="mt-6 space-y-3 rounded-xl border border-border bg-card p-6">
            <label className="block text-sm">Owner key<input type="password" value={key} onChange={(e) => setKey(e.target.value)} className={input + " mt-1"} /></label>
            <button className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Unlock</button>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </form>
        ) : (
          <>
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
                  <button onClick={async () => { await remove({ data: { key, callsign: t.callsign } }); reload(); }} className="text-xs text-destructive hover:underline">Remove</button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
