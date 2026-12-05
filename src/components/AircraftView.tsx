import { Component, Suspense, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { Euler, Group, Quaternion } from "three";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import type { Airport, Flight, Position } from "@/lib/use-live-data";
import FlightMap from "./FlightMap";
import Map3D from "./Map3D";
import { routeOf } from "@/lib/route-math";

const WHITE = "#e8edf3", BLUE = "#1d4ed8", GREY = "#64748b", GLASS = "#0f172a";

/** Simple procedural 737 built from primitives: nose points to -Z, right wing +X. */
function Boeing737() {
  return <group scale={0.55}>
    <mesh rotation-x={Math.PI / 2}><cylinderGeometry args={[1, 1, 14, 24]} /><meshStandardMaterial color={WHITE} metalness={0.3} roughness={0.4} /></mesh>
    <mesh position={[0, 0, -7]} scale={[1, 1, 2.2]}><sphereGeometry args={[1, 24, 16, 0, Math.PI * 2, 0, Math.PI]} /><meshStandardMaterial color={WHITE} /></mesh>
    <mesh position={[0, 0, -7]} rotation-x={-Math.PI / 2} scale={[1, 2.2, 1]}><sphereGeometry args={[1, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={WHITE} /></mesh>
    <mesh position={[0, 0.45, -8.4]} rotation-x={0.5}><boxGeometry args={[1.1, 0.35, 0.8]} /><meshStandardMaterial color={GLASS} /></mesh>
    <mesh position={[0, 0.1, 9]} rotation-x={-Math.PI / 2}><coneGeometry args={[1, 4, 24]} /><meshStandardMaterial color={WHITE} /></mesh>
    <mesh position={[0, -0.35, 0]}><boxGeometry args={[2.02, 0.15, 14]} /><meshStandardMaterial color={BLUE} /></mesh>
    {[1, -1].map((side) => <group key={side}>
      <mesh position={[side * 5.5, -0.4, 0.8]} rotation-y={side * -0.45}><boxGeometry args={[9.5, 0.25, 2.6]} /><meshStandardMaterial color={WHITE} /></mesh>
      <mesh position={[side * 3.6, -1.15, -0.9]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.65, 0.55, 2.6, 20]} /><meshStandardMaterial color={GREY} metalness={0.6} roughness={0.3} /></mesh>
      <mesh position={[side * 10, 0.2, 2.8]} rotation-z={side * -0.3}><boxGeometry args={[0.15, 1.3, 0.9]} /><meshStandardMaterial color={BLUE} /></mesh>
      <mesh position={[side * 2.3, 0.3, 9.4]} rotation-y={side * -0.5}><boxGeometry args={[3.8, 0.15, 1.3]} /><meshStandardMaterial color={WHITE} /></mesh>
    </group>)}
    <mesh position={[0, 2.3, 9.2]} rotation-x={-0.6}><boxGeometry args={[0.2, 4, 2.2]} /><meshStandardMaterial color={BLUE} /></mesh>
  </group>;
}

function Model({ flight, ready }: { flight: Flight; ready: () => void }) {
  const group = useRef<Group>(null);
  const firstFrame = useRef(true);
  const target = useMemo(() => new Quaternion(), []);
  const angles = useMemo(() => new Euler(0, 0, 0, "YXZ"), []);
  useFrame(() => {
    if (!group.current) return;
    // Camera orbits freely; the aircraft shows real pitch and bank relative to the flight direction.
    angles.set(flight.pitch * Math.PI / 180, 0, -flight.roll * Math.PI / 180, "YXZ");
    target.setFromEuler(angles);
    group.current.quaternion.slerp(target, firstFrame.current ? 1 : 0.16);
    group.current.userData["telemetry"] = { heading: flight.heading, pitch: flight.pitch, roll: flight.roll };
    if (firstFrame.current) { firstFrame.current = false; requestAnimationFrame(ready); }
  });
  return <group ref={group} name="live-aircraft"><Boeing737 /></group>;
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
      <AircraftBoundary><Canvas camera={{ position: [9, 4, 9], fov: 45 }} dpr={[1, 1.5]}>
        <ambientLight intensity={1.3} /><directionalLight position={[6, 12, 4]} intensity={2} />
        <Environment resolution={64}><Lightformer intensity={2} position={[0, 5, 0]} scale={[10, 10, 1]} /><Lightformer intensity={1} position={[-5, 1, -1]} rotation-y={Math.PI / 2} scale={[20, 1, 1]} /></Environment>
        <Suspense fallback={null}><Model flight={flight} ready={markReady} /></Suspense>
        <OrbitControls enablePan={false} minDistance={7} maxDistance={24} />
      </Canvas></AircraftBoundary>
      {!ready && <p className="pointer-events-none absolute inset-x-0 top-1/2 text-center text-primary">Loading 737…</p>}
      <div className="pointer-events-none absolute bottom-3 left-4 font-mono text-xs text-muted-foreground">Pitch {Math.round(flight.pitch)}° · Bank {Math.round(flight.roll)}°</div>
    </div>
    <section className="grid h-[32%] min-h-[180px] max-h-[340px] shrink-0 grid-cols-2 border-t border-border">
      <div className="flex min-w-0 flex-col border-r border-border"><h3 className="shrink-0 px-3 py-2 font-mono text-xs text-primary">3D VIEW AHEAD</h3><div className="min-h-0 flex-1"><Map3D flight={flight} trail={trail} plan={routeOf(flight)} arrival={(() => { const a = airports.find((x) => x[0] === flight.arrival); return a ? [a[2], a[3]] as [number, number] : null; })()} /></div></div>
      <div className="flex min-w-0 flex-col"><div className="shrink-0 px-3 py-2"><h3 className="font-mono text-xs text-primary">FLIGHT PLAN</h3><p className="truncate font-mono text-[10px] text-muted-foreground">{flight.departure || "Not set"} → {flight.arrival || "Not set"} · direct</p></div><div className="min-h-0 flex-1"><FlightMap flight={flight} airports={airports} trail={trail} overview /></div></div>
    </section>
  </div>;
}