import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Flight, Position } from "@/lib/use-live-data";
import type { Waypoint } from "@/lib/route-math";
import {
  AmbientLight,
  Camera,
  DirectionalLight,
  Euler,
  Group,
  Matrix4,
  Quaternion,
  Scene,
  Vector3,
  WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import aircraftAsset from "@/assets/boeing-737-original-assembled.glb.asset.json";
import { prepareAircraft, updateAircraftGear } from "@/lib/aircraft-model";
import { coloredSegments } from "@/lib/trail-colors";

maplibregl.setWorkerUrl(workerUrl);

/** Tilted 3D chase map (free OpenFreeMap style, OSM data) that looks the way the aircraft is heading. */
export default function Map3D({
  flight,
  trail,
  plan,
  arrival,
  onReady,
  onError,
}: {
  flight: Flight;
  trail: Position[];
  plan: Waypoint[];
  arrival: [number, number] | null;
  onReady: () => void;
  onError: () => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const live = useRef({ flight, trail, plan, arrival });
  live.current = { flight, trail, plan, arrival };
  const callbacks = useRef({ onReady, onError });
  callbacks.current = { onReady, onError };
  const updateLines = useRef<() => void>(() => {});
  useEffect(() => {
    if (!el.current) return;
    const m = new maplibregl.Map({
      container: el.current,
      style: "https://tiles.openfreemap.org/styles/liberty",
      center: [flight.lon, flight.lat],
      zoom: 15,
      pitch: 60,
      bearing: flight.heading,
      maxPitch: 80,
      renderWorldCopies: false,
      canvasContextAttributes: { antialias: true },
    });
    m.addControl(new maplibregl.NavigationControl(), "bottom-right");
    let disposed = false;
    let renderer: WebGLRenderer | null = null;
    let ready = false;
    let lastTime = 0;
    let prepared: ReturnType<typeof prepareAircraft> | null = null;
    const scene = new Scene();
    const camera = new Camera();
    const attitude = new Group();
    scene.add(attitude, new AmbientLight(0xffffff, 2));
    const sunlight = new DirectionalLight(0xffffff, 3);
    sunlight.position.set(0, -70, 100);
    scene.add(sunlight);
    const target = new Quaternion();
    const euler = new Euler(0, 0, 0, "YXZ");
    new GLTFLoader().load(
      aircraftAsset.url,
      (gltf) => {
        if (disposed) return;
        prepared = prepareAircraft(gltf.scene);
        // The map supplies a custom projection, so Three's default frustum test can hide the model.
        prepared.aircraft.traverse((node) => { node.frustumCulled = false; });
        attitude.add(prepared.aircraft);
        m.triggerRepaint();
      },
      undefined,
      () => callbacks.current.onError(),
    );
    const css = getComputedStyle(document.documentElement);
    const token = (name: string) => css.getPropertyValue(name).trim();
    const line = (coords: [number, number][]) => ({
      type: "Feature" as const,
      properties: {},
      geometry: { type: "LineString" as const, coordinates: coords },
    });
    updateLines.current = () => {
      const data = live.current;
      const segments = coloredSegments(data.trail).map((segment) => ({
        ...line(segment.points.map(([lat, lon]) => [lon, lat])),
        properties: { color: token(segment.token) },
      }));
      (m.getSource("trail") as maplibregl.GeoJSONSource | undefined)?.setData({
        type: "FeatureCollection",
        features: segments,
      });
      const ahead: [number, number][] = [
        [data.flight.lon, data.flight.lat],
        ...data.plan.map((w) => [w.lon, w.lat] as [number, number]),
      ];
      if (data.arrival) ahead.push([data.arrival[1], data.arrival[0]]);
      (m.getSource("plan") as maplibregl.GeoJSONSource | undefined)?.setData(line(ahead));
    };
    m.on("load", () => {
      m.addSource("trail", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({
        id: "trail",
        type: "line",
        source: "trail",
        paint: { "line-color": ["get", "color"], "line-width": 4 },
      });
      m.addSource("plan", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({
        id: "plan",
        type: "line",
        source: "plan",
        paint: { "line-color": token("--gold"), "line-width": 2, "line-dasharray": [2, 2] },
      });
      updateLines.current();
      m.addLayer({
        id: "live-737",
        type: "custom",
        renderingMode: "3d",
        onAdd: (_map, gl) => {
          renderer = new WebGLRenderer({ canvas: m.getCanvas(), context: gl, antialias: true });
          renderer.autoClear = false;
        },
        render: (_gl, options) => {
          if (!renderer || !prepared) return;
          const f = live.current.flight;
          const now = performance.now();
          const dt = Math.min((now - lastTime) / 1000, 0.05);
          lastTime = now;
          const altitude = Math.max(0, f.altitude * 0.3048);
          const coordinate = maplibregl.MercatorCoordinate.fromLngLat([f.lon, f.lat], altitude);
          // Airliner symbol is enlarged for legibility; geographic position and altitude stay exact.
          const meters = Math.max(140, altitude * 0.13);
          const scale = (coordinate.meterInMercatorCoordinateUnits() * meters) / 40;
          euler.set(
            (-f.pitch * Math.PI) / 180,
            (-f.heading * Math.PI) / 180,
            (f.roll * Math.PI) / 180,
            "YXZ",
          );
          target.setFromEuler(euler);
          attitude.quaternion.slerp(target, ready ? 1 - Math.exp(-8 * dt) : 1);
          updateAircraftGear(prepared.gear, f.gear_position);
          const matrix = new Matrix4()
            .makeTranslation(coordinate.x, coordinate.y, coordinate.z)
            .scale(new Vector3(scale, -scale, scale))
            .multiply(new Matrix4().makeRotationX(Math.PI / 2));
          camera.projectionMatrix
            .fromArray(options.defaultProjectionData.mainMatrix)
            .multiply(matrix);
          camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
          renderer.resetState();
          renderer.clearDepth();
          renderer.render(scene, camera);
          if (!ready) {
            ready = true;
            callbacks.current.onReady();
          }
          m.triggerRepaint();
        },
      });
      m.setCenterElevation(Math.max(0, live.current.flight.altitude * 0.3048));
    });
    map.current = m;
    const resize = new ResizeObserver(() => m.resize());
    resize.observe(el.current);
    return () => {
      disposed = true;
      resize.disconnect();
      m.remove();
      renderer?.dispose();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    m.setCenterElevation(Math.max(0, flight.altitude * 0.3048));
    m.easeTo({
      center: [flight.lon, flight.lat],
      bearing: flight.heading,
      zoom: 15,
      duration: 650,
    });
    updateLines.current();
  }, [flight, trail, plan, arrival]);
  return <div ref={el} className="h-full w-full" />;
}
