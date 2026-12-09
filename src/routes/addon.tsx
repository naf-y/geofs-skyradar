import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { buildAddonScript } from "@/lib/addon-script";
import { chooseLibraryPhoto, getAircraftPhotoLibrary, getPilotAccess } from "@/lib/pilot.functions";
import { useAuth } from "@/lib/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import type { AircraftPhoto } from "@/lib/use-live-data";

export const Route = createFileRoute("/addon")({
  head: () => ({
    meta: [
      { title: "Connect GeoFS — SkyRadar" },
      {
        name: "description",
        content: "Sign in to SkyRadar, get your personal GeoFS add-on and see your recent flights.",
      },
      { property: "og:title", content: "Connect GeoFS — SkyRadar" },
      {
        property: "og:description",
        content: "Get your personal SkyRadar add-on for GeoFS and manage your pilot account.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AddonPage,
});

type History = {
  id: string;
  callsign: string;
  departure: string | null;
  arrival: string | null;
  distance_nm: number;
  max_altitude: number;
  ended_at: string;
};
const PHOTO_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function AddonPage() {
  const { user, ready } = useAuth();
  const access = useServerFn(getPilotAccess);
  const loadLibrary = useServerFn(getAircraftPhotoLibrary);
  const choosePhoto = useServerFn(chooseLibraryPhoto);
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [profile, setProfile] = useState({ display_name: "", callsign: "", geofs_id: "" });
  const [saved, setSaved] = useState("");
  const [history, setHistory] = useState<History[]>([]);
  const [photo, setPhoto] = useState<AircraftPhoto | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [aircraftName, setAircraftName] = useState("");
  const [photoStatus, setPhotoStatus] = useState("");
  const [uploading, setUploading] = useState(false);
  const [library, setLibrary] = useState<{ id: string; aircraft: string; airline: string; credit: string; license: string; source_url: string; url: string | null }[]>([]);

  useEffect(() => {
    if (!user) return;
    loadLibrary().then(setLibrary).catch(() => setError("Could not load the aircraft photo library."));
    access()
      .then((r) => setToken(r.token))
      .catch(() => setError("Could not load your add-on code."));
    supabase
      .from("pilot_profiles")
      .select("display_name,callsign,geofs_id")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data)
          setProfile({
            display_name: data.display_name ?? "",
            callsign: data.callsign ?? "",
            geofs_id: data.geofs_id ?? "",
          });
      });
    supabase
      .from("flight_history")
      .select("id,callsign,departure,arrival,distance_nm,max_altitude,ended_at")
      .order("ended_at", { ascending: false })
      .limit(20)
      .then(({ data }) => setHistory(data ?? []));
    supabase
      .from("aircraft_photos")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setPhoto(data);
          setAircraftName(data.aircraft);
        }
      });
  }, [user, access, loadLibrary]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaved("");
    if (!user) return;
    const geofs = profile.geofs_id.trim();
    if (geofs && !/^[1-9]\d{0,11}$/.test(geofs)) return setSaved("GeoFS ID must be numbers only.");
    const { error } = await supabase.from("pilot_profiles").upsert({
      user_id: user.id,
      display_name: profile.display_name.trim().slice(0, 40) || null,
      callsign: profile.callsign.trim().toUpperCase().slice(0, 24) || null,
      geofs_id: geofs || null,
      updated_at: new Date().toISOString(),
    });
    setSaved(error ? "Could not save." : "Saved.");
  };
  const removeFlight = async (id: string) => {
    await supabase.from("flight_history").delete().eq("id", id);
    setHistory((h) => h.filter((x) => x.id !== id));
  };

  const savePhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const aircraft = aircraftName.trim().slice(0, 60);
    if (!aircraft) return setPhotoStatus("Enter the aircraft shown in the photo.");
    if (!photoFile && !photo) return setPhotoStatus("Choose a photo first.");
    if (photoFile && (!PHOTO_TYPES[photoFile.type] || photoFile.size > 5 * 1024 * 1024))
      return setPhotoStatus("Use a JPG, PNG or WebP image up to 5 MB.");
    setUploading(true);
    setPhotoStatus("");
    let storagePath = photo?.storage_path ?? "";
    let contentType = photo?.content_type ?? "image/jpeg";
    if (photoFile) {
      storagePath = `${user.id}/${crypto.randomUUID()}.${PHOTO_TYPES[photoFile.type]}`;
      contentType = photoFile.type;
      const { error: uploadError } = await supabase.storage
        .from("aircraft-photos")
        .upload(storagePath, photoFile, { contentType, upsert: false });
      if (uploadError) {
        setUploading(false);
        return setPhotoStatus("The photo could not be uploaded. Please try again.");
      }
    }
    const row = {
      user_id: user.id,
      aircraft,
      storage_path: storagePath,
      content_type: contentType,
      updated_at: new Date().toISOString(),
      status: "approved",
      reviewed_at: null,
    };
    if (!photoFile && photo?.storage_path.startsWith("library:")) {
      const photoId = photo.storage_path.split(":")[1] ?? "";
      const selected = await choosePhoto({ data: { photoId } });
      setPhoto({ ...selected, reviewed_at: null });
      setAircraftName(selected.aircraft);
      setPhotoStatus("Library photo selected.");
      setUploading(false);
      return;
    }
    const { error: saveError } = await supabase.from("aircraft_photos").upsert(row);
    if (saveError) {
      if (photoFile) await supabase.storage.from("aircraft-photos").remove([storagePath]);
      setUploading(false);
      return setPhotoStatus("The photo could not be saved. Please try again.");
    }
    if (photoFile && photo?.storage_path.startsWith(`${user.id}/`) && photo.storage_path !== storagePath)
      await supabase.storage.from("aircraft-photos").remove([photo.storage_path]);
    setPhoto(row);
    setPhotoFile(null);
    setPhotoStatus("Photo saved. It now appears on your live flight.");
    setUploading(false);
  };

  const removePhoto = async () => {
    if (!user || !photo) return;
    setUploading(true);
    const { error: deleteError } = await supabase
      .from("aircraft_photos")
      .delete()
      .eq("user_id", user.id);
    if (deleteError) {
      setUploading(false);
      return setPhotoStatus("The photo could not be removed.");
    }
    await supabase.storage.from("aircraft-photos").remove([photo.storage_path]);
    setPhoto(null);
    setPhotoFile(null);
    setPhotoStatus("Photo removed.");
    setUploading(false);
  };

  const script = token
    ? buildAddonScript("https://geofs-skyradar.lovable.app/api/public/report", token)
    : "";
  const input =
    "w-full rounded-md border border-input bg-muted px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring";
  const photoUrl =
    photo && user
      ? `/api/public/aircraft-photo/${user.id}?v=${encodeURIComponent(photo.updated_at)}`
      : null;
  return (
    <main className="min-h-screen bg-background px-4 py-10 text-foreground">
      <div className="mx-auto max-w-3xl">
        <Link to="/" className="text-sm text-primary">
          ← Back to radar
        </Link>
        <h1 className="mt-6 text-3xl font-bold">Connect GeoFS</h1>
        {ready && !user && (
          <section className="mt-8 space-y-3">
            <p className="text-sm text-muted-foreground">
              Sign in with your email and password to get your personal add-on. This keeps others
              from flying under your name.
            </p>
            <Link
              to="/auth"
              search={{ next: "/addon" }}
              className="inline-block rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
            >
              Sign in / Sign up
            </Link>
          </section>
        )}
        {user && (
          <>
            <section className="mt-8 space-y-4">
              <h2 className="text-xl font-semibold">Your add-on</h2>
              <p className="text-sm text-muted-foreground">
                Keep this code private. Paste it into the GeoFS console after spawning, then press
                START. Your trail stays on the radar after landing until you press STOP.
              </p>
              <Button
                disabled={!script}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(script);
                    setCopied(true);
                  } catch {
                    setError("Copy the code from the box below.");
                  }
                }}
              >
                {copied ? "Copied" : "Copy add-on code"}
              </Button>
              {script && (
                <pre className="max-h-48 overflow-auto rounded-md bg-muted p-3 font-mono text-xs">
                  {script}
                </pre>
              )}
            </section>
            <form onSubmit={saveProfile} className="mt-10 space-y-3">
              <h2 className="text-xl font-semibold">Your account</h2>
              <label className="block text-sm">
                Display name
                <input
                  value={profile.display_name}
                  maxLength={40}
                  onChange={(e) => setProfile({ ...profile, display_name: e.target.value })}
                  className={input}
                />
              </label>
              <label className="block text-sm">
                Default callsign
                <input
                  value={profile.callsign}
                  maxLength={24}
                  onChange={(e) =>
                    setProfile({ ...profile, callsign: e.target.value.toUpperCase() })
                  }
                  className={input + " font-mono"}
                />
              </label>
              <label className="block text-sm">
                GeoFS ID (shown on your flight)
                <input
                  inputMode="numeric"
                  value={profile.geofs_id}
                  maxLength={12}
                  onChange={(e) => setProfile({ ...profile, geofs_id: e.target.value })}
                  className={input}
                />
              </label>
              <div className="flex items-center gap-3">
                <Button type="submit">Save</Button>
                <span className="text-sm text-muted-foreground">{saved}</span>
                <Button
                  type="button"
                  variant="outline"
                  className="ml-auto"
                  onClick={() => supabase.auth.signOut()}
                >
                  Sign out
                </Button>
              </div>
            </form>
            <form onSubmit={savePhoto} className="mt-10 space-y-3">
              <h2 className="text-xl font-semibold">Your aircraft photo</h2>
              <p className="text-sm text-muted-foreground">
                Add a photo you have permission to share. It will appear when someone selects your
                live flight. JPG, PNG or WebP, up to 5 MB.
              </p>
              {photoUrl && (
                <img
                  src={photoUrl}
                  alt={photo?.aircraft ?? "Your aircraft"}
                  className="max-h-72 w-full rounded-md border border-border object-cover"
                />
              )}
              <label className="block text-sm">
                Aircraft in this photo
                <input
                  value={aircraftName}
                  maxLength={60}
                  placeholder="KLM Boeing 777-300ER"
                  onChange={(e) => setAircraftName(e.target.value)}
                  className={input}
                />
              </label>
              <label className="block text-sm">
                Photo
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
                  className={input}
                />
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" disabled={uploading}>
                  {uploading ? "Saving…" : photo ? "Save photo" : "Upload photo"}
                </Button>
                {photo && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={uploading}
                    onClick={removePhoto}
                  >
                    Remove photo
                  </Button>
                )}
                <span role="status" className="text-sm text-muted-foreground">
                  {photoStatus}
                </span>
              </div>
            </form>
            <section className="mt-10">
              <h2 className="text-xl font-semibold">Recent flights</h2>
              {history.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  Flights appear here after you press STOP in GeoFS.
                </p>
              ) : (
                history.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between border-b border-border py-2 font-mono text-sm"
                  >
                    <span>
                      <b className="text-primary">{h.callsign}</b> {h.departure || "----"} →{" "}
                      {h.arrival || "----"}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {h.distance_nm} nm · FL{Math.round(h.max_altitude / 100)} ·{" "}
                      {new Date(h.ended_at).toLocaleDateString()}{" "}
                      <button onClick={() => removeFlight(h.id)} className="ml-2 text-destructive">
                        ✕
                      </button>
                    </span>
                  </div>
                ))
              )}
            </section>
          </>
        )}
        {error && (
          <p role="alert" className="mt-4 text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
    </main>
  );
}
