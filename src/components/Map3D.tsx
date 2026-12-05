import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Flight, Position } from "@/lib/use-live-data";
import type { Waypoint } from "@/lib/route-math";

maplibregl.setWorkerUrl(workerUrl);

/** Tilted 3D chase map (free OpenFreeMap style, OSM data) that looks the way the aircraft is heading. */
export default function Map3D({ flight, trail, plan, arrival }: { flight: Flight; trail: Position[]; plan: Waypoint[]; arrival: [number, number] | null }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const marker = useRef<maplibregl.Marker | null>(null);
  useEffect(() => {
    if (!el.current) return;
    const m = new maplibregl.Map({ container: el.current, style: "https://tiles.openfreemap.org/styles/liberty", center: [flight.lon, flight.lat], zoom: 11, pitch: 65, bearing: flight.heading, maxPitch: 80 });
    const dot = document.createElement("div");
    dot.innerHTML = '<svg width="34" height="34" viewBox="0 0 24 24"><path fill="#facc15" stroke="#000" stroke-width="0.5" d="M12 1.2c.8 0 1.3.9 1.3 2.2v5.4l8.7 5.2c.3.2.5.5.5.9v1.3l-9.2-2.6v5.3l2.4 1.8v1.3L12 21.1 8.3 22.2v-1.3l2.4-1.8v-5.3L1.5 16.4v-1.3c0-.4.2-.7.5-.9l8.7-5.2V3.4c0-1.3.5-2.2 1.3-2.2z"/></svg>';
    marker.current = new maplibregl.Marker({ element: dot, rotationAlignment: "map" }).setLngLat([flight.lon, flight.lat]).addTo(m);
    m.on("load", () => {
      m.addSource("trail", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({ id: "trail", type: "line", source: "trail", paint: { "line-color": "#22d3ee", "line-width": 4 } });
      m.addSource("plan", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({ id: "plan", type: "line", source: "plan", paint: { "line-color": "#facc15", "line-width": 2, "line-dasharray": [2, 2] } });
    });
    map.current = m;
    return () => { m.remove(); map.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    marker.current?.setLngLat([flight.lon, flight.lat]).setRotation(flight.heading);
    m.easeTo({ center: [flight.lon, flight.lat], bearing: flight.heading, duration: 1800 });
    const line = (coords: [number, number][]) => ({ type: "Feature" as const, properties: {}, geometry: { type: "LineString" as const, coordinates: coords } });
    const ahead: [number, number][] = [[flight.lon, flight.lat], ...plan.map((w) => [w.lon, w.lat] as [number, number])];
    if (arrival) ahead.push([arrival[1], arrival[0]]);
    (m.getSource("trail") as maplibregl.GeoJSONSource | undefined)?.setData(line(trail.map((p) => [p.lon, p.lat])));
    (m.getSource("plan") as maplibregl.GeoJSONSource | undefined)?.setData(line(ahead));
  }, [flight, trail, plan, arrival]);
  return <div ref={el} className="h-full w-full" />;
}
