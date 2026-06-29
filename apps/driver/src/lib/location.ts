// Device location for the driver app (pickup proximity, "enable location" tip,
// and the road-following route on the in-progress trip map).
import * as Location from 'expo-location';

const GOOGLE_KEY = process.env.EXPO_PUBLIC_GOOGLE_PLACES_KEY;
const MAPS = 'https://maps.googleapis.com/maps/api';

export type LatLng = { latitude: number; longitude: number };

/** Great-circle distance between two points, in km. */
export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * Road-following route between two points via the Google Directions API.
 * Returns the decoded path, or null if we can't get one (no key, network error,
 * no route) — callers fall back to a straight line.
 */
export async function getRoute(origin: LatLng, dest: LatLng): Promise<LatLng[] | null> {
  if (!GOOGLE_KEY) return null;
  const url =
    `${MAPS}/directions/json?mode=driving` +
    `&origin=${origin.latitude},${origin.longitude}` +
    `&destination=${dest.latitude},${dest.longitude}` +
    `&key=${GOOGLE_KEY}`;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      status?: string;
      routes?: Array<{ overview_polyline?: { points?: string } }>;
    };
    const encoded = data.routes?.[0]?.overview_polyline?.points;
    return data.status === 'OK' && encoded ? decodePolyline(encoded) : null;
  } catch {
    return null;
  }
}

// Decode an "encoded polyline" string (precision 5) into lat/lng points.
function decodePolyline(encoded: string): LatLng[] {
  const points: LatLng[] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;
  while (index < encoded.length) {
    let result = 0;
    let shift = 0;
    let b: number;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    lat += result & 1 ? ~(result >> 1) : result >> 1;
    result = 0;
    shift = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    lng += result & 1 ? ~(result >> 1) : result >> 1;
    points.push({ latitude: lat / 1e5, longitude: lng / 1e5 });
  }
  return points;
}

/**
 * Walk a route by a progress fraction [0..1] and return both the current point
 * and the remaining path ahead of it. Used to glide the trip car ALONG the real
 * road geometry (and draw the directions still to come) instead of cutting in a
 * straight line. Distance is measured cumulatively so the car tracks real road
 * length, not a naive index split.
 */
export function routeProgress(
  route: LatLng[],
  fraction: number,
): { point: LatLng; remaining: LatLng[] } | null {
  if (route.length === 0) return null;
  if (route.length === 1) return { point: route[0], remaining: route.slice() };

  const f = Math.min(Math.max(fraction, 0), 1);
  // Cumulative segment lengths.
  const segLen: number[] = [];
  let total = 0;
  for (let i = 1; i < route.length; i++) {
    const d = haversineKm(route[i - 1], route[i]);
    segLen.push(d);
    total += d;
  }
  if (total === 0) return { point: route[0], remaining: route.slice() };

  let target = f * total;
  for (let i = 0; i < segLen.length; i++) {
    if (target <= segLen[i] || i === segLen.length - 1) {
      const t = segLen[i] === 0 ? 0 : target / segLen[i];
      const a = route[i];
      const b = route[i + 1];
      const point = {
        latitude: a.latitude + (b.latitude - a.latitude) * t,
        longitude: a.longitude + (b.longitude - a.longitude) * t,
      };
      // Remaining = the interpolated point, then every vertex after it.
      return { point, remaining: [point, ...route.slice(i + 1)] };
    }
    target -= segLen[i];
  }
  // Fraction == 1 (or rounding) → end of route.
  return { point: route[route.length - 1], remaining: [route[route.length - 1]] };
}

/** Whether foreground location is already granted — checked WITHOUT prompting. */
export async function hasLocationPermission(): Promise<boolean> {
  const { status } = await Location.getForegroundPermissionsAsync();
  return status === 'granted';
}

/**
 * Prompt for permission and return the current position, or null if declined /
 * unavailable. Caller decides what to do with null.
 */
export async function getCurrentLocation(): Promise<LatLng | null> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') return null;
  try {
    // High accuracy (GPS) so the pin lands on the actual street rather than a
    // neighbouring district. GPS can be slow to get a first fix, so race it
    // against a timeout and fall back to the last known position.
    const fresh = Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), 8000));
    const pos =
      (await Promise.race([fresh, timeout])) ?? (await Location.getLastKnownPositionAsync());
    if (!pos) return null;
    return { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
  } catch {
    const last = await Location.getLastKnownPositionAsync().catch(() => null);
    return last ? { latitude: last.coords.latitude, longitude: last.coords.longitude } : null;
  }
}
