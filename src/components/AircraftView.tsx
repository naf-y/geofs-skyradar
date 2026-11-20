import { Component, Suspense, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, OrbitControls, useGLTF } from "@react-three/drei";
import { Euler, Group, Quaternion } from "three";
import aircraft from "@/assets/boeing-737-assembled.glb.asset.json";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import type { Airport, Flight, Position } from "@/lib/use-live-data";
import FlightMap from "./FlightMap";

function Model({ flight, ready }: { flight: Flight; ready: () => void }) {
  const { scene } = useGLTF(aircraft.url);
  const clone = useMemo(() => scene.clone(true), [scene]);
  const group = useRef<Group>(null);
  const firstFrame = useRef(true);
  const target = useMemo(() => new Quaternion(), []);
  const angles = useMemo(() => new Euler(0, 0, 0, "YXZ"), []);
  useFrame(() => {
    if (!group.current) return;
    angles.set(flight.pitch * Math.PI / 180, -flight.heading * Math.PI / 180, -flight.roll * Math.PI / 180, "YXZ");
    target.setFromEuler(angles);
    // Wall-clock smoothing also works on slower devices; no fake orbit or motion.
    group.current.quaternion.slerp(target, firstFrame.current ? 1 : 0.16);
    group.current.userData["telemetry"] = { heading: flight.heading, pitch: flight.pitch, roll: flight.roll };
    if (firstFrame.current) { firstFrame.current = false; requestAnimationFrame(ready); }
  });
  return <group ref={group} name="live-aircraft"><primitive object={clone} /></group>;
}

class AircraftBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() { return this.state.failed ? <div role="alert" className="absolute inset-0 flex items-center justify-center text-muted-foreground">3D aircraft could not load. Your flight maps are still live.</div> : this.props.children; }
}

export default function AircraftView({ flight, airports, trail, onClose }: { flight: Flight; airports: Airport[]; trail: Position[]; onClose: () => void }) {
  const [ready, setReady] = useState(false);
  const markReady = useMemo(() => () => setReady(true), []);
  return <div className="absolute inset-0 z-[700] flex flex-col bg-background" data-scene-ready={ready || undefined}>
    <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-3">
      <div className="min-w-0 font-mono"><h2 className="truncate text-xl font-bold text-primary">{flight.callsign}</h2><p className="text-xs text-muted-foreground">737 · {Math.round(flight.altitude).toLocaleString()} ft · {Math.round(flight.speed)} kt · {Math.round(flight.heading)}°</p></div>
      <Button aria-label="Close 3D view" variant="outline" size="icon" onClick={onClose}><X /></Button>
    </header>
    <div className="relative min-h-0 flex-1">
      <AircraftBoundary><Canvas camera={{ position: [10, 6, 11], fov: 45 }} dpr={[1, 1.5]}>
        <ambientLight intensity={1.3} /><directionalLight position={[6, 12, 4]} intensity={2} />
        <Environment resolution={64}><Lightformer intensity={2} position={[0, 5, 0]} scale={[10, 10, 1]} /><Lightformer intensity={1} position={[-5, 1, -1]} rotation-y={Math.PI / 2} scale={[20, 1, 1]} /></Environment>
        <Suspense fallback={null}><Model flight={flight} ready={markReady} /></Suspense>
        <OrbitControls enablePan={false} minDistance={7} maxDistance={24} />
      </Canvas></AircraftBoundary>
      {!ready && <p className="pointer-events-none absolute inset-x-0 top-1/2 text-center text-primary">Loading 737…</p>}
      <div className="pointer-events-none absolute bottom-3 left-4 font-mono text-xs text-muted-foreground">Pitch {Math.round(flight.pitch)}° · Bank {Math.round(flight.roll)}°</div>
    </div>
    <section className="grid h-[32%] min-h-[180px] max-h-[340px] shrink-0 grid-cols-2 border-t border-border">
      <div className="flex min-w-0 flex-col border-r border-border"><h3 className="shrink-0 px-3 py-2 font-mono text-xs text-primary">LIVE POSITION</h3><div className="min-h-0 flex-1"><FlightMap flight={flight} airports={airports} trail={trail} /></div></div>
      <div className="flex min-w-0 flex-col"><div className="shrink-0 px-3 py-2"><h3 className="font-mono text-xs text-primary">FLIGHT PLAN</h3><p className="truncate font-mono text-[10px] text-muted-foreground">{flight.departure || "Not set"} → {flight.arrival || "Not set"} · direct</p></div><div className="min-h-0 flex-1"><FlightMap flight={flight} airports={airports} trail={trail} overview /></div></div>
    </section>
  </div>;
}