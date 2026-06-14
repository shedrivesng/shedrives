// Shared fare maths for both apps (and, later, the server).
//
// SheDrives charges a per-tier PER-MINUTE rate. To stop a driver padding a fare
// by crawling, "traffic protection" charges only HALF the minute rate whenever
// the vehicle is moving below 15 km/h (detected from GPS speed on the device).
//
// These are pure functions with no React/Supabase deps so they can run in the
// booking estimate, the driver's live meter, and any future server-side
// re-pricing without divergence.

/** Below this GPS speed (km/h) the ride is "in traffic" and billed at half. */
export const TRAFFIC_SPEED_KMH = 15;

/** Fraction of the normal minute rate charged while in slow traffic. */
export const TRAFFIC_RATE_FACTOR = 0.5;

/**
 * Fallback per-minute rates by tier id. The `ride_types` table (column
 * `per_minute`) is the source of truth; this map is the client-side safety net
 * for an old ride row or a tier the catalog hasn't loaded yet.
 */
export const RIDE_RATE_PER_MIN: Record<string, number> = {
  sheGo: 235,
  sheComfort: 285,
  sheElite: 335,
};

/** Per-minute rate for a tier id, defaulting to SheGo if unknown. */
export function ratePerMinuteFor(rideTypeId: string | null | undefined): number {
  return (rideTypeId && RIDE_RATE_PER_MIN[rideTypeId]) || RIDE_RATE_PER_MIN.sheGo;
}

/** True when the (smoothed) GPS speed puts the ride into the half-rate band. */
export function isInTraffic(speedKmh: number | null | undefined): boolean {
  return speedKmh != null && speedKmh < TRAFFIC_SPEED_KMH;
}

/**
 * Effective naira-per-minute given the current speed: the full tier rate when
 * moving normally, half when in slow traffic. An unknown speed (null) bills the
 * full rate — we never penalise the rider for a missing GPS reading.
 */
export function effectiveRatePerMin(perMinute: number, speedKmh: number | null | undefined): number {
  return isInTraffic(speedKmh) ? perMinute * TRAFFIC_RATE_FACTOR : perMinute;
}

/** Booking quote: rate × estimated minutes, rounded to the nearest ₦50. */
export function estimateFare(minutes: number, perMinute: number): number {
  return Math.round((perMinute * minutes) / 50) * 50;
}
