import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  Crosshair,
  Eye,
  Radio,
  PlaneLanding,
  PlaneTakeoff,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { emergencyLabel } from "@/lib/flight-rules";
import {
  loadAirports,
  useAcars,
  useAircraftPhoto,
  useLiveFlights,
  useFlightTrail,
  useTags,
  useWatchers,
  type Airport,
  type Flight,
  type Tag,
} from "@/lib/use-live-data";
import { Button } from "@/components/ui/button";
import logo from "@/assets/skyradar-navigation-logo.png.asset.json";
import { coloredSegments } from "@/lib/trail-colors";
import { etaMinutes, remainingNm, routeOf } from "@/lib/route-math";
import { aircraftSymbol } from "@/lib/aircraft-symbols";
import symbolAtlas from "@/assets/aircraft-symbols.png.asset.json";

const AircraftView = lazy(() => import("./AircraftView"));

function planeColor(f: Flight, tags: Record<string, Tag>) {
  if (emergencyLabel(f.squawk)) return "var(--emergency)";
  const tag = tags[f.callsign];
  if (tag) return tag.color;
  return "var(--plane)";
}

function escapeHtml(s: string) {
  return s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c,
  );
}

function planeIcon(f: Flight, tags: Record<string, Tag>, selected: boolean) {
  const color = planeColor(f, tags);
  const emerg = !!emergencyLabel(f.squawk);
  const cls = emerg ? "plane-emergency" : "";
  const labelColor = f.is_owner && !tags[f.callsign] && !emerg ? "var(--gold)" : color;
  const symbol = aircraftSymbol(f.aircraft);
  const size = (selected ? 30 : 22) * symbol.scale;
  const col = (symbol.index - 1) % 6;
  const row = Math.floor((symbol.index - 1) / 6);
  const mask = `-webkit-mask-image:url(&quot;${symbolAtlas.url}&quot;);mask-image:url(&quot;${symbolAtlas.url}&quot;);-webkit-mask-size:${size * 6}px ${size * 3}px;mask-size:${size * 6}px ${size * 3}px;-webkit-mask-position:-${col * size}px -${row * size}px;mask-position:-${col * size}px -${row * size}px;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat`;
  return L.divIcon({
    className: "plane-icon",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div class="${cls}" style="color:${color};position:relative">
      <div class="aircraft-glyph" aria-hidden="true" style="width:${size}px;height:${size}px;background-color:${color};transform:rotate(${f.heading}deg);${selected ? "filter:drop-shadow(0 0 6px currentColor);" : ""}${mask}"></div>
      <div class="plane-label" style="position:absolute;left:${size + 2}px;top:2px;color:${labelColor}">${emerg ? "⚠ " : ""}${escapeHtml(f.callsign)}${tags[f.callsign]?.label ? ` · ${escapeHtml(tags[f.callsign]?.label ?? "")}` : ""}</div>
    </div>`,
  });
}

export default function RadarApp() {
  const flights = useLiveFlights();
  const { tags } = useTags();
  const [airports, setAirports] = useState<Airport[]>([]);
  const [selAirport, setSelAirport] = useState<Airport | null>(null);
  const [selFlight, setSelFlight] = useState<string | null>(null);
  const [follow, setFollow] = useState(false);
  const [view3d, setView3d] = useState(false);
  const trail = useFlightTrail(selFlight);
  const [query, setQuery] = useState("");
  const [panel, setPanel] = useState<"live" | "acars" | "updates" | null>("live");
  const watchers = useWatchers(selFlight);
  const acars = useAcars();
  const selectedPhoto = useAircraftPhoto(selFlight);

  const mapEl = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const planeMarkers = useRef(new Map<string, L.Marker>());
  const selectAirportRef = useRef(setSelAirport);
  selectAirportRef.current = (a) => {
    setSelFlight(null);
    setFollow(false);
    setSelAirport(a);
  };

  useEffect(() => {
    if (!mapEl.current || map.current) return;
    const m = L.map(mapEl.current, {
      zoomControl: false,
      preferCanvas: true,
      minZoom: 2,
      maxBounds: [
        [-85, -180],
        [85, 180],
      ],
      maxBoundsViscosity: 1,
    }).setView([30, 10], 3);
    L.control.zoom({ position: "bottomright" }).addTo(m);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
      noWrap: true,
      className: "radar-tiles",
    }).addTo(m);
    map.current = m;

    const renderer = L.canvas({ padding: 0.5 });
    const layers = [L.layerGroup(), L.layerGroup(), L.layerGroup()];
    loadAirports().then((list) => {
      if (map.current !== m) return;
      setAirports(list);
      for (const a of list) {
        const mk = L.circleMarker([a[2], a[3]], {
          renderer,
          radius: a[4] === 0 ? 2.5 : a[4] === 1 ? 1.8 : 1.2,
          color: a[4] === 0 ? "#7dd3fc" : a[4] === 1 ? "#5b8db8" : "#3d5a78",
          weight: 1,
          fillOpacity: 0.8,
        });
        mk.bindTooltip(`ICAO ${a[0]}${a[5] ? " · IATA " + a[5] : ""} — ${a[1]}`);
        mk.on("click", () => selectAirportRef.current(a));
        layers[a[4]]?.addLayer(mk);
      }
      const sync = () => {
        const z = m.getZoom();
        [0, 3, 6].forEach((minZ, i) => (z >= minZ ? layers[i]?.addTo(m) : layers[i]?.remove()));
      };
      m.on("zoomend", sync);
      sync();
    });
    return () => {
      m.remove();
      map.current = null;
    };
  }, []);

  // Sync plane markers
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const seen = new Set<string>();
    for (const f of flights) {
      seen.add(f.pilot_id);
      let mk = planeMarkers.current.get(f.pilot_id);
      const icon = planeIcon(f, tags, f.pilot_id === selFlight);
      if (!mk) {
        mk = L.marker([f.lat, f.lon], { icon, zIndexOffset: 1000 }).addTo(m);
        const id = f.pilot_id;
        mk.on("click", () => {
          setSelAirport(null);
          setSelFlight(id);
        });
        planeMarkers.current.set(f.pilot_id, mk);
      } else {
        mk.setLatLng([f.lat, f.lon]);
        mk.setIcon(icon);
      }
      if (follow && f.pilot_id === selFlight) m.panTo([f.lat, f.lon], { animate: true });
    }
    for (const [id, mk] of planeMarkers.current)
      if (!seen.has(id)) {
        mk.remove();
        planeMarkers.current.delete(id);
      }
  }, [flights, tags, selFlight, follow]);

  const flight = flights.find((f) => f.pilot_id === selFlight) ?? null;
  useEffect(() => {
    const m = map.current;
    if (!m || !flight) return;
    const layers = L.layerGroup().addTo(m);
    const style = getComputedStyle(document.documentElement);
    const color = style.getPropertyValue("--primary").trim();
    for (const segment of coloredSegments(trail))
      L.polyline(segment.points, {
        color: style.getPropertyValue(segment.token).trim(),
        weight: 3,
        opacity: 0.95,
      }).addTo(layers);
    const departure = airports.find((a) => a[0] === flight.departure);
    const arrival = airports.find((a) => a[0] === flight.arrival);
    const plan = routeOf(flight);
    if (plan.length > 0) {
      L.polyline(
        plan.map((w) => [w.lat, w.lon] as [number, number]),
        { color, weight: 2, opacity: 0.8, dashArray: "2 6" },
      )
        .bindTooltip(
          `GeoFS flight plan · ${plan
            .map((w) => w.id)
            .filter(Boolean)
            .join(" ")}`,
        )
        .addTo(layers);
      for (const w of plan)
        L.circleMarker([w.lat, w.lon], { radius: 3, color, weight: 1, fillOpacity: 1 })
          .bindTooltip(w.id || "Waypoint")
          .addTo(layers);
    } else if (departure && arrival && Math.abs(departure[3] - arrival[3]) < 180)
      L.polyline(
        [
          [departure[2], departure[3]],
          [arrival[2], arrival[3]],
        ],
        { color, weight: 1.5, opacity: 0.35, dashArray: "4 8" },
      )
        .bindTooltip(`Flight plan · ${departure[0]} → ${arrival[0]} · direct`)
        .addTo(layers);
    if (arrival && Math.abs(flight.lon - arrival[3]) < 180)
      L.polyline(
        [
          [flight.lat, flight.lon],
          [arrival[2], arrival[3]],
        ],
        { color, weight: 1.5, opacity: 0.6, dashArray: "6 8" },
      ).addTo(layers);
    return () => {
      layers.remove();
    };
  }, [flight, trail, airports]);
  const deps = selAirport ? flights.filter((f) => f.departure === selAirport[0]) : [];
  const arrs = selAirport ? flights.filter((f) => f.arrival === selAirport[0]) : [];
  const emergencies = flights.filter((f) => emergencyLabel(f.squawk));

  const results = useMemo(() => {
    const q = query.trim().toUpperCase();
    if (q.length < 2) return [];
    const fl = flights
      .filter((f) => f.callsign.includes(q))
      .slice(0, 5)
      .map((f) => ({ kind: "flight" as const, f }));
    const ap = airports
      .filter(
        (a) =>
          a[0].startsWith(q) ||
          a[5] === q ||
          a[1].toUpperCase().includes(q) ||
          a[6].toUpperCase().includes(q),
      )
      .sort((x, y) => x[4] - y[4])
      .slice(0, 8)
      .map((a) => ({ kind: "airport" as const, a }));
    return [...fl, ...ap];
  }, [query, flights, airports]);

  const goAirport = (a: Airport) => {
    selectAirportRef.current(a);
    map.current?.setView([a[2], a[3]], 10);
    setQuery("");
  };
  const goFlight = (f: Flight) => {
    setSelAirport(null);
    setSelFlight(f.pilot_id);
    map.current?.setView([f.lat, f.lon], 8);
    setQuery("");
  };

  return (
    <div className="relative h-screen w-full overflow-hidden bg-background">
      <div ref={mapEl} className="absolute inset-0 z-0" />

      <header className="absolute left-0 right-0 top-0 z-[500] flex items-center gap-3 border-b border-border bg-background/85 px-4 py-2 backdrop-blur">
        <div className="flex items-center gap-2 shrink-0 font-mono text-sm font-bold tracking-widest text-primary">
          <img src={logo.url} alt="SkyRadar" className="h-7 w-28 object-contain" />
        </div>
        <span className="hidden font-mono text-xs text-muted-foreground sm:inline">
          {flights.length} live · {airports.length.toLocaleString()} airports
        </span>
        <div className="ml-auto flex shrink-0 gap-1.5 sm:gap-2">
          <button
            aria-label="Live"
            onClick={() => setPanel(panel === "live" ? null : "live")}
            className={`flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-xs font-semibold ${panel === "live" ? "bg-accent" : ""}`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Live</span>
          </button>
          <button
            aria-label="ACARS"
            onClick={() => setPanel(panel === "acars" ? null : "acars")}
            className={`flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-xs font-semibold ${panel === "acars" ? "bg-accent" : ""}`}
          >
            <Radio className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">ACARS</span>
          </button>
          <button
            aria-label="Upcoming updates"
            onClick={() => setPanel(panel === "updates" ? null : "updates")}
            className={`flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-xs font-semibold ${panel === "updates" ? "bg-accent" : ""}`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Updates</span>
          </button>
          <Link
            to="/addon"
            className="whitespace-nowrap rounded-md bg-primary px-2 py-1.5 sm:px-3 text-xs font-semibold text-primary-foreground hover:opacity-90"
          >
            <span className="sm:hidden">GeoFS</span>
            <span className="hidden sm:inline">Add to GeoFS</span>
          </Link>
          <Link
            to="/owner"
            className="rounded-md border border-border px-2 py-1.5 sm:px-3 text-xs font-semibold text-foreground hover:bg-accent"
          >
            Owner
          </Link>
        </div>
      </header>

      <aside className="absolute left-3 top-14 z-[500] flex max-h-[calc(100vh-4.5rem)] w-[min(340px,calc(100vw-1.5rem))] flex-col gap-2 overflow-y-auto pb-3">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search airport (EHAM) or callsign"
            className="w-full rounded-lg border border-border bg-card/95 py-2 pl-9 pr-3 font-mono text-sm uppercase text-foreground outline-none placeholder:normal-case placeholder:text-muted-foreground focus:ring-2 focus:ring-ring"
          />
          {results.length > 0 && (
            <div className="absolute mt-1 w-full overflow-hidden rounded-lg border border-border bg-card shadow-xl">
              {results.map((r) =>
                r.kind === "flight" ? (
                  <button
                    key={r.f.pilot_id}
                    onClick={() => goFlight(r.f)}
                    className="block w-full px-3 py-2 text-left text-sm hover:bg-accent"
                  >
                    ✈ <span className="font-mono font-bold">{r.f.callsign}</span>{" "}
                    <span className="text-muted-foreground">{r.f.aircraft}</span>
                  </button>
                ) : (
                  <button
                    key={r.a[0]}
                    onClick={() => goAirport(r.a)}
                    className="block w-full px-3 py-2 text-left text-sm hover:bg-accent"
                  >
                    <span className="font-mono font-bold text-primary">{r.a[0]}</span>
                    {r.a[5] && (
                      <span className="font-mono text-muted-foreground"> / {r.a[5]}</span>
                    )}{" "}
                    {r.a[1]} <span className="text-muted-foreground">{r.a[7]}</span>
                  </button>
                ),
              )}
            </div>
          )}
        </div>

        {emergencies.length > 0 && (
          <div className="rounded-lg border border-emergency bg-emergency/15 p-3 text-sm">
            <div className="mb-1 flex items-center gap-2 font-bold text-emergency">
              <AlertTriangle className="h-4 w-4" /> Emergencies
            </div>
            {emergencies.map((f) => (
              <button
                key={f.pilot_id}
                onClick={() => goFlight(f)}
                className="block font-mono text-xs hover:underline"
              >
                {f.callsign} · {f.squawk} {emergencyLabel(f.squawk)}
              </button>
            ))}
          </div>
        )}

        {selAirport && (
          <div className="overflow-y-auto rounded-lg border border-border bg-card/95 p-4 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <div className="font-mono text-2xl font-bold text-primary">
                  {selAirport[0]}
                  {selAirport[5] && (
                    <span className="ml-2 text-base text-muted-foreground">{selAirport[5]}</span>
                  )}
                </div>
                <div className="font-mono text-[10px] text-muted-foreground">
                  ICAO {selAirport[0]}
                  {selAirport[5] ? ` · IATA ${selAirport[5]}` : ""}
                </div>
                <div className="text-sm">{selAirport[1]}</div>
                <div className="text-xs text-muted-foreground">
                  {[selAirport[6], selAirport[7]].filter(Boolean).join(", ")}
                </div>
              </div>
              <button onClick={() => setSelAirport(null)} aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <FlightList
              title="Departures"
              icon={<PlaneTakeoff className="h-4 w-4" />}
              list={deps}
              other={(f) => f.arrival}
              onPick={goFlight}
            />
            <FlightList
              title="Arrivals"
              icon={<PlaneLanding className="h-4 w-4" />}
              list={arrs}
              other={(f) => f.departure}
              onPick={goFlight}
            />
          </div>
        )}

        {flight && (
          <div className="rounded-lg border border-border bg-card/95 p-4 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <div
                  className="flex items-center gap-2 font-mono text-2xl font-bold"
                  style={{ color: planeColor(flight, tags) }}
                >
                  {emergencyLabel(flight.squawk) && <AlertTriangle className="h-5 w-5" />}
                  {flight.callsign}
                </div>
                <div className="text-xs text-muted-foreground">
                  {flight.aircraft || "Unknown aircraft"}{flight.airline ? ` · ${flight.airline}` : ""}
                  {tags[flight.callsign]?.label && ` · ${tags[flight.callsign]?.label}`}
                </div>
                <div className="mt-1 font-mono text-xs text-muted-foreground">Pilot = {flight.callsign}</div>
                {flight.geofs_id && (
                  <div className="mt-1 font-mono text-xs text-muted-foreground">
                    GeoFS ID {flight.geofs_id} · self-reported
                  </div>
                )}
              </div>
              <button
                onClick={() => {
                  setSelFlight(null);
                  setFollow(false);
                }}
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {selectedPhoto.photo && selectedPhoto.url && (
              <figure className="mt-3 overflow-hidden rounded-md border border-border bg-muted">
                <img
                  src={selectedPhoto.url}
                  alt={`${selectedPhoto.photo.aircraft} shared by ${flight.callsign}`}
                  className="max-h-52 w-full object-cover"
                  loading="lazy"
                />
                <figcaption className="px-2 py-1.5 text-xs text-muted-foreground">
                  {selectedPhoto.photo.aircraft} · {selectedPhoto.photo.sourceUrl ? <a href={selectedPhoto.photo.sourceUrl} target="_blank" rel="noreferrer" className="underline">{selectedPhoto.photo.credit} · {selectedPhoto.photo.license}</a> : "pilot photo"}
                </figcaption>
              </figure>
            )}
            <div className="mt-3 flex items-center justify-between rounded-md bg-muted p-3 font-mono">
              <AirportCode code={flight.departure} airports={airports} onPick={goAirport} />
              <span className="text-muted-foreground">→</span>
              <AirportCode code={flight.arrival} airports={airports} onPick={goAirport} />
            </div>
            {(() => {
              const plan = routeOf(flight);
              const arr = airports.find((a) => a[0] === flight.arrival);
              const left = remainingNm(flight, plan, arr ? { lat: arr[2], lon: arr[3] } : null);
              const eta = etaMinutes(left, flight.speed);
              return (
                <>
                  <div className="mt-1 text-xs text-muted-foreground">
                    Flight plan ·{" "}
                    {plan.length
                      ? plan.map((w) => w.id || "WPT").join(" › ")
                      : `${flight.departure || "Not set"} → ${flight.arrival || "Not set"} · direct`}
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                    <Stat
                      label="Distance left"
                      value={left === null ? "—" : `${Math.round(left).toLocaleString()} nm`}
                    />
                    <Stat
                      label="Time left"
                      value={
                        eta === null
                          ? "—"
                          : eta >= 60
                            ? `${Math.floor(eta / 60)}h ${eta % 60}m`
                            : `${eta} min`
                      }
                    />
                  </div>
                </>
              );
            })()}
            {emergencyLabel(flight.squawk) && (
              <div className="mt-2 rounded-md bg-emergency/20 p-2 text-center text-sm font-bold text-emergency">
                SQUAWK {flight.squawk} · {emergencyLabel(flight.squawk)}
              </div>
            )}
            <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
              <Eye className="h-3.5 w-3.5" /> {watchers[flight.pilot_id] ?? 0} watching live
            </div>
            {acars
              .filter((m) => m.pilot_id === flight.pilot_id)
              .slice(0, 3)
              .map((m) => (
                <div key={m.id} className="mt-1 rounded bg-muted px-2 py-1 font-mono text-[11px]">
                  <span className="text-primary">ACARS</span> {m.message}
                </div>
              ))}
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <Stat label="Altitude" value={`${Math.round(flight.altitude).toLocaleString()} ft`} />
              <Stat label="Speed" value={`${Math.round(flight.speed)} kt`} />
              <Stat
                label="Heading"
                value={`${Math.round(((flight.heading % 360) + 360) % 360)}°`}
              />
              <Stat label="Squawk" value={flight.squawk} />
            </div>
            <button
              onClick={() => setFollow((v) => !v)}
              className={`mt-3 flex w-full items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-semibold ${follow ? "bg-primary text-primary-foreground" : "border border-border hover:bg-accent"}`}
            >
              <Crosshair className="h-4 w-4" /> {follow ? "Following" : "Follow"}
            </button>
            <Button variant="outline" className="mt-2 w-full" onClick={() => setView3d(true)}>
              3D aircraft
            </Button>
          </div>
        )}
      </aside>

      {panel && (
        <aside className="absolute bottom-20 left-3 right-3 z-[600] max-h-[40vh] sm:bottom-auto sm:left-auto sm:right-3 sm:top-14 sm:max-h-[calc(100vh-8rem)] sm:w-[300px] overflow-y-auto rounded-lg border border-border bg-card/95 p-4 shadow-xl">
          <div className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {panel === "live"
              ? "Most watched right now"
              : panel === "acars"
                ? "ACARS feed"
                : "Coming to SkyRadar"}
            <button onClick={() => setPanel(null)} aria-label="Close">
              <X className="h-4 w-4" />
            </button>
          </div>
          {panel === "live" ? (
            (() => {
              const ranked = flights
                .map((f) => ({ f, n: watchers[f.pilot_id] ?? 0 }))
                .filter((r) => r.n >= 2)
                .sort((a, b) => b.n - a.n)
                .slice(0, 10);
              return ranked.length === 0 ? (
                <div className="text-xs text-muted-foreground">
                  Pilots appear here once at least 2 people watch their flight.
                </div>
              ) : (
                ranked.map((r, i) => (
                  <button
                    key={r.f.pilot_id}
                    onClick={() => goFlight(r.f)}
                    className="flex w-full items-center justify-between rounded px-2 py-1 font-mono text-sm hover:bg-accent"
                  >
                    <span>
                      <span className="mr-2 text-muted-foreground">#{i + 1}</span>
                      <span
                        className="font-bold"
                        style={{
                          color: r.f.is_owner && !tags[r.f.callsign] ? "var(--gold)" : undefined,
                        }}
                      >
                        {r.f.callsign}
                      </span>
                    </span>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Eye className="h-3 w-3" />
                      {r.n}
                    </span>
                  </button>
                ))
              );
            })()
          ) : panel === "acars" ? (
            acars.length === 0 ? (
              <div className="text-xs text-muted-foreground">
                No ACARS messages yet. Pilots send them from the GeoFS panel.
              </div>
            ) : (
              acars.map((m) => {
                const live = flights.find((f) => f.pilot_id === m.pilot_id);
                return (
                  <button
                    key={m.id}
                    disabled={!live}
                    onClick={() => live && goFlight(live)}
                    className="block w-full border-b border-border py-1.5 text-left font-mono text-xs last:border-0 enabled:hover:bg-accent"
                  >
                    <span className="font-bold text-primary">{m.callsign}</span>{" "}
                    <span className="text-muted-foreground">
                      {new Date(m.created_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    <div>{m.message}</div>
                  </button>
                );
              })
            )
          ) : (
            <div className="space-y-3 text-xs">
              <p className="text-muted-foreground">Planned next for the GeoFS community:</p>
              {[
                ["Member pages", "A member's callsigns and completed flights in one place."],
                ["Flight ideas", "A free route helper for choosing your next trip."],
                ["Bug reports", "A simple way to send problems to the owner."],
                ["More photo options", "A growing pilot-shared aircraft gallery."],
              ].map(([title, text]) => (
                <div key={title} className="rounded-md bg-muted p-2">
                  <p className="font-semibold text-primary">{title}</p>
                  <p className="mt-0.5 text-muted-foreground">{text}</p>
                </div>
              ))}
            </div>
          )}
        </aside>
      )}

      {view3d && flight && (
        <Suspense
          fallback={
            <div className="absolute inset-0 z-[700] flex items-center justify-center bg-background text-primary">
              Loading aircraft…
            </div>
          }
        >
          <AircraftView
            flight={flight}
            airports={airports}
            trail={trail}
            onClose={() => setView3d(false)}
          />
        </Suspense>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-muted p-2">
      <div className="text-muted-foreground">{label}</div>
      <div className="font-mono text-sm font-bold">{value}</div>
    </div>
  );
}

function AirportCode({
  code,
  airports,
  onPick,
}: {
  code: string | null;
  airports: Airport[];
  onPick: (a: Airport) => void;
}) {
  if (!code) return <span className="text-lg text-muted-foreground">----</span>;
  const a = airports.find((x) => x[0] === code);
  return (
    <button
      disabled={!a}
      onClick={() => a && onPick(a)}
      className="text-left hover:underline"
      title={a?.[1]}
    >
      <div className="text-lg font-bold">{code}</div>
      <div className="max-w-[110px] truncate text-[10px] text-muted-foreground">
        {a?.[6] || a?.[1] || ""}
      </div>
    </button>
  );
}

function FlightList({
  title,
  icon,
  list,
  other,
  onPick,
}: {
  title: string;
  icon: React.ReactNode;
  list: Flight[];
  other: (f: Flight) => string | null;
  onPick: (f: Flight) => void;
}) {
  return (
    <div className="mt-4">
      <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {icon}
        {title} ({list.length})
      </div>
      {list.length === 0 ? (
        <div className="text-xs text-muted-foreground">
          No live {title.toLowerCase()} right now.
        </div>
      ) : (
        list.map((f) => (
          <button
            key={f.pilot_id}
            onClick={() => onPick(f)}
            className="flex w-full justify-between rounded px-2 py-1 font-mono text-sm hover:bg-accent"
          >
            <span className="font-bold">
              {emergencyLabel(f.squawk) ? "⚠ " : ""}
              {f.callsign}
            </span>
            <span className="text-muted-foreground">{other(f) ?? "----"}</span>
          </button>
        ))
      )}
    </div>
  );
}
