import { useEffect, useRef } from "react";
import L from "leaflet";
import type { Airport, Flight, Position } from "@/lib/use-live-data";
import { coloredSegments } from "@/lib/trail-colors";

/** The same public OSM basemap as the radar, with no identity data. */
export default function FlightMap({ flight, airports, trail, overview = false }: { flight: Flight; airports: Airport[]; trail: Position[]; overview?: boolean }) {
  const element = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const route = useRef<L.LayerGroup | null>(null);
  const lastPlan = useRef("");
  useEffect(() => {
    if (!element.current) return;
    const instance = L.map(element.current, { zoomControl: false, attributionControl: true, minZoom: 2, maxBounds: [[-85, -180], [85, 180]], maxBoundsViscosity: 1 });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "&copy; OpenStreetMap contributors", maxZoom: 19, noWrap: true, className: "radar-tiles" }).addTo(instance);
    route.current = L.layerGroup().addTo(instance);
    map.current = instance;
    const observer = new ResizeObserver(() => instance.invalidateSize());
    observer.observe(element.current);
    return () => { observer.disconnect(); instance.remove(); map.current = null; route.current = null; lastPlan.current = ""; };
  }, []);
  useEffect(() => {
    const instance = map.current;
    const layer = route.current;
    if (!instance || !layer) return;
    layer.clearLayers();
    const styles = getComputedStyle(document.documentElement);
    const color = styles.getPropertyValue("--primary").trim();
    const departure = airports.find((a) => a[0] === flight.departure);
    const arrival = airports.find((a) => a[0] === flight.arrival);
    for (const segment of coloredSegments(trail)) L.polyline(segment.points, { color: styles.getPropertyValue(segment.token).trim(), weight: 3 }).addTo(layer);
    if (departure && arrival && Math.abs(departure[3] - arrival[3]) <= 180) L.polyline([[departure[2], departure[3]], [arrival[2], arrival[3]]], { color, weight: 2, dashArray: "5 7", opacity: 0.5 }).addTo(layer);
    if (arrival && Math.abs(flight.lon - arrival[3]) <= 180) L.polyline([[flight.lat, flight.lon], [arrival[2], arrival[3]]], { color, weight: 2, dashArray: "5 7" }).addTo(layer);
    for (const airport of [departure, arrival]) if (airport) L.circleMarker([airport[2], airport[3]], { radius: 4, color, fillOpacity: 1 }).bindTooltip(airport[0], { permanent: true, direction: "top" }).addTo(layer);
    L.marker([flight.lat, flight.lon], { icon: L.divIcon({ className: "plane-icon", iconSize: [24, 24], iconAnchor: [12, 12], html: `<svg width="24" height="24" viewBox="0 0 24 24" style="color:var(--primary);transform:rotate(${flight.heading}deg)"><path fill="currentColor" d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/></svg>` }) }).addTo(layer);
    const plan = `${flight.pilot_id}/${flight.departure}/${flight.arrival}/${overview}`;
    if (overview) {
      if (lastPlan.current !== plan) {
        const points: L.LatLngTuple[] = [[flight.lat, flight.lon]];
        for (const a of [departure, arrival]) if (a && Math.abs(a[3] - flight.lon) <= 180) points.push([a[2], a[3]]);
        instance.fitBounds(L.latLngBounds(points), { padding: [28, 28], maxZoom: 8 });
      }
    } else instance.setView([flight.lat, flight.lon], 7, { animate: false });
    lastPlan.current = plan;
  }, [flight, airports, trail, overview]);
  return <div ref={element} className="h-full min-h-0 w-full" aria-label={overview ? "Flight plan map" : "Live aircraft location map"} />;
}