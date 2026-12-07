import { useState } from "react";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import type { Airport, Flight, Position } from "@/lib/use-live-data";
import Map3D from "./Map3D";
import { etaMinutes, remainingNm, routeOf } from "@/lib/route-math";

export default function AircraftView({ flight, airports, trail, onClose }: { flight: Flight; airports: Airport[]; trail: Position[]; onClose: () => void }) {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const arrival = airports.find((a) => a[0] === flight.arrival);
  const distance = remainingNm(flight, routeOf(flight), arrival ? { lat: arrival[2], lon: arrival[3] } : null);
  const eta = etaMinutes(distance, flight.speed);
  return <div className="absolute inset-0 z-[700] flex flex-col bg-background" data-scene-ready={ready || undefined}>
    <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-3">
      <div className="min-w-0 font-mono"><h2 className="truncate text-xl font-bold text-primary">{flight.callsign}</h2><p className="text-xs text-muted-foreground">737 · {Math.round(flight.altitude).toLocaleString()} ft · {Math.round(flight.speed)} kt · {Math.round(flight.heading)}°</p></div>
      <Button aria-label="Close 3D view" variant="outline" size="icon" onClick={onClose}><X /></Button>
    </header>
    <div className="relative min-h-0 flex-1">
      <Map3D flight={flight} trail={trail} plan={routeOf(flight)} arrival={arrival ? [arrival[2], arrival[3]] : null} onReady={() => setReady(true)} onError={() => setFailed(true)} />
      {!ready && !failed && <p className="pointer-events-none absolute inset-x-0 top-1/2 bg-background/80 py-2 text-center text-primary">Loading aircraft and world map…</p>}
      {failed && <p role="alert" className="absolute inset-x-0 top-1/2 bg-background/90 py-2 text-center text-destructive">Aircraft could not load. Close and reopen this view to retry.</p>}
      <div className="pointer-events-none absolute left-3 top-3 max-w-[calc(100%-1.5rem)] bg-background/90 px-3 py-2 font-mono text-xs text-foreground">
        <p className="text-primary">{flight.departure || "----"} → {flight.arrival || "----"}</p>
        <p>{distance === null ? "Distance unavailable" : `${Math.round(distance).toLocaleString()} nm remaining`}{eta === null ? "" : ` · ${Math.round(eta)} min`}</p>
        <p className="mt-1 text-muted-foreground">Pitch {Math.round(flight.pitch)}° · Bank {Math.round(flight.roll)}° · Gear {flight.gear_position === null ? "unknown" : flight.gear_position >= 0.98 ? "down" : flight.gear_position <= 0.02 ? "up" : "moving"}</p>
      </div>
    </div>
  </div>;
}