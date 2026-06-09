// Dynamic fare estimation.
//
// Fare = ₦350 per estimated trip-minute + a flat per-tier surcharge (SheGo +0,
// SheComfort +1000, SheElite +1500). We estimate the trip from the straight-line
// distance between pickup and drop-off, scaled up for real roads, at a typical
// city speed. It's an estimate — swap in a routing API (LocationIQ/Google
// Directions) later for exact duration without touching callers.
import type { LatLng } from './location';

export const FARE_PER_MINUTE = 350;

const ROAD_FACTOR = 1.3; // straight-line → road distance fudge
const AVG_SPEED_KMH = 26; // typical Nigerian city traffic
const MIN_TRIP_MINUTES = 5; // never quote an unrealistically tiny trip

/** Great-circle distance between two points, in km. */
export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Estimated trip duration in whole minutes from pickup + drop-off. */
export function estimateTripMinutes(pickup: LatLng, dropoff: LatLng): number {
  const km = haversineKm(pickup, dropoff) * ROAD_FACTOR;
  const minutes = (km / AVG_SPEED_KMH) * 60;
  return Math.max(MIN_TRIP_MINUTES, Math.round(minutes));
}

/** Fare for a tier given the trip duration. Rounded to the nearest ₦50. */
export function estimateFare(minutes: number, surcharge: number): number {
  const raw = FARE_PER_MINUTE * minutes + surcharge;
  return Math.round(raw / 50) * 50;
}
