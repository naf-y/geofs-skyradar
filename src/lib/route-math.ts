// Plain great-circle math for remaining distance and ETA (no AI involved).
export type Pt = { lat: number; lon: number };

export function distanceNm(a: Pt, b: Pt): number {
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 3440.065 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Distance from the aircraft through the remaining waypoints (nearest-ahead onwards) to the arrival. */
export function remainingNm(pos: Pt, waypoints: Pt[], arrival: Pt | null): number | null {
  const path = [...waypoints];
  if (arrival) path.push(arrival);
  if (!path.length) return null;
  // Start from the waypoint closest to the aircraft, then skip it if the next one is closer overall.
  let start = 0, best = Infinity;
  path.forEach((p, i) => { const d = distanceNm(pos, p); if (d < best) { best = d; start = i; } });
  const next = path[start + 1];
  if (next && distanceNm(pos, next) < distanceNm(path[start]!, next)) start += 1;
  let total = distanceNm(pos, path[start]!);
  for (let i = start + 1; i < path.length; i++) total += distanceNm(path[i - 1]!, path[i]!);
  return total;
}

/** Minutes to go at the current ground speed; null when too slow to estimate (e.g. on the ground). */
export function etaMinutes(remaining: number | null, speedKt: number): number | null {
  if (remaining === null || speedKt < 50) return null;
  return Math.round((remaining / speedKt) * 60);
}

export type Waypoint = { id: string; lat: number; lon: number };
export const routeOf = (f: { route: unknown }): Waypoint[] => (Array.isArray(f.route) ? (f.route as Waypoint[]) : []);
