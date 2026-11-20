export const ALTITUDE_BANDS = [
  { max: 2000, token: "--trail-low", label: "0–2,000 ft" },
  { max: 10000, token: "--trail-green", label: "2,000–10,000 ft" },
  { max: 15000, token: "--trail-teal", label: "10,000–15,000 ft" },
  { max: 20000, token: "--trail-blue", label: "15,000–20,000 ft" },
  { max: 35000, token: "--trail-high", label: "20,000–35,000 ft" },
  { max: 43000, token: "--trail-red", label: "35,000–43,000 ft" },
  { max: Infinity, token: "--trail-purple", label: "43,000+ ft" },
] as const;

/** Shared endpoints belong to the band beginning at that altitude. */
export function altitudeToken(altitude: number | null) {
  if (altitude === null || !Number.isFinite(altitude)) return "--muted-foreground";
  return ALTITUDE_BANDS.find((band) => altitude < band.max)?.token ?? "--trail-purple";
}

export type TrailPoint = { lat: number; lon: number; altitude: number | null };
export function coloredSegments(points: TrailPoint[]) {
  const segments: { points: [number, number][]; token: string }[] = [];
  for (let i = 1; i < points.length; i++) {
    const previous = points[i - 1];
    const point = points[i];
    if (!previous || !point || Math.abs(previous.lon - point.lon) > 180) continue;
    const token = altitudeToken(previous.altitude);
    const last = segments[segments.length - 1];
    const end = last?.points[last.points.length - 1];
    if (last && last.token === token && end?.[0] === previous.lat && end[1] === previous.lon) last.points.push([point.lat, point.lon]);
    else segments.push({ token, points: [[previous.lat, previous.lon], [point.lat, point.lon]] });
  }
  return segments;
}