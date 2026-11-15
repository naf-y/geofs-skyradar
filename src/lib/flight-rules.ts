// Shared, browser-safe rules for squawks, airports and flight freshness.
export const EMERGENCY_SQUAWKS: Record<string, string> = {
  "7500": "Hijack",
  "7600": "Radio failure",
  "7700": "General emergency",
};

/** Normal pilots: 0-4 digits. Owner: 0-8 digits. Digits only. */
export function isValidSquawk(squawk: string, isOwner: boolean): boolean {
  const max = isOwner ? 8 : 4;
  return new RegExp(`^\\d{0,${max}}$`).test(squawk);
}

export function emergencyLabel(squawk: string | null | undefined): string | null {
  return squawk ? (EMERGENCY_SQUAWKS[squawk] ?? null) : null;
}

/** ICAO airport codes are exactly 4 letters/digits; returns null when invalid or empty. */
export function normalizeIcao(code: unknown): string | null {
  if (typeof code !== "string") return null;
  const c = code.trim().toUpperCase();
  return /^[A-Z0-9]{4}$/.test(c) ? c : null;
}

/** A flight disappears from the radar after this long without an update. */
export const STALE_MS = 60_000;
export function isLive(updatedAt: string, now = Date.now()): boolean {
  return now - new Date(updatedAt).getTime() < STALE_MS;
}
