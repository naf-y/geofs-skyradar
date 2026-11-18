import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";
import { Group } from "three";
import aircraft from "@/assets/boeing-737.glb.asset.json";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import type { Flight } from "@/lib/use-live-data";

function Model({ heading, ready }: { heading: number; ready: () => void }) {
  const { scene } = useGLTF(aircraft.url);
  const clone = useMemo(() => scene.clone(true), [scene]);
  const group = useRef<Group>(null);
  useEffect(ready, [ready]);
  useFrame((_, delta) => { if (group.current) { const target = -heading * Math.PI / 180; const diff = Math.atan2(Math.sin(target - group.current.rotation.y), Math.cos(target - group.current.rotation.y)); group.current.rotation.y += diff * Math.min(delta * 3, 1); } });
  return <group ref={group}><primitive object={clone} /></group>;
}

export default function AircraftView({ flight, onClose }: { flight: Flight; onClose: () => void }) {
  const [ready, setReady] = useState(false);
  const markReady = useMemo(() => () => setReady(true), []);
  return <div className="absolute inset-0 z-[700] bg-background" data-scene-ready={ready || undefined}>
    <Canvas camera={{ position: [9, 6, 10], fov: 45 }} dpr={[1, 1.5]}>
      <ambientLight intensity={2} /><directionalLight position={[6, 12, 4]} intensity={3} /><directionalLight position={[-8, 4, -3]} intensity={2} />
      <Suspense fallback={null}><Model heading={flight.heading} ready={markReady} /></Suspense>
      <OrbitControls enablePan={false} minDistance={6} maxDistance={24} />
    </Canvas>
    <div className="absolute left-4 top-4 font-mono"><h2 className="text-xl font-bold text-primary">{flight.callsign}</h2><p className="text-xs text-muted-foreground">737 · {Math.round(flight.altitude).toLocaleString()} ft · {Math.round(flight.speed)} kt · {Math.round(flight.heading)}°</p></div>
    {!ready && <p className="absolute inset-x-0 top-1/2 text-center text-primary">Loading 737…</p>}
    <Button aria-label="Close 3D view" variant="outline" size="icon" onClick={onClose} className="absolute right-4 top-4"><X /></Button>
  </div>;
}