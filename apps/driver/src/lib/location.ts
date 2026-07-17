// Device location for the driver app (pickup proximity, "enable location" tip,
// and the road-following route on the in-progress trip map).
import * as Location from 'expo-location';
import { Linking, Platform } from 'react-native';

const GOOGLE_KEY = process.env.EXPO_PUBLIC_GOOGLE_PLACES_KEY;
const MAPS = 'https://maps.googleapis.com/maps/api';

export type LatLng = { latitude: number; longitude: number };

// A single turn-by-turn instruction from the Directions API, used by the black
// directions card + the full directions list on the go-to-pickup and trip
// screens.
export type TurnStep = {
  instruction: string; // plain text ("Turn right onto Silver Lake Rd")
  distanceText: string; // "150 m", "1.2 km" — until this step's maneuver
  maneuver: string; // "turn-right", "roundabout-left", … ('' for a plain "continue")
};

// How close (km) the driver must be to a point to count as "here" — the moment
// we auto-mark arrival at the pickup and un-grey Complete at the drop-off.
// Mirrors the rider's own `DRIVER_HERE_KM` so both sides flip together.
export const DRIVER_HERE_KM = 0.15;

/**
 * Hand off to real turn-by-turn navigation in the Google Maps app — the driver
 * gets Google's animated, voice-guided, "turn left here" arrow directions
 * instead of our in-app line. This is how Uber/Bolt drivers navigate too: we
 * don't rebuild a nav engine, we launch the one on the phone.
 *
 * Android: `google.navigation:` drops the driver straight into drive mode.
 * iOS / fallback: the universal Maps URL opens the Google Maps app if it's
 * installed (or the browser), one tap from "Start". Best-effort — a missing
 * app or a decline just does nothing rather than throwing.
 */
export async function openTurnByTurn(dest: LatLng): Promise<void> {
  const { latitude, longitude } = dest;
  const web = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}&travelmode=driving`;
  try {
    if (Platform.OS === 'android') {
      const nav = `google.navigation:q=${latitude},${longitude}&mode=d`;
      if (await Linking.canOpenURL(nav)) {
        await Linking.openURL(nav);
        return;
      }
    }
    await Linking.openURL(web);
  } catch {
    // no navigation app available / user declined — nothing to do
  }
}

/**
 * Rough driving minutes to cover `km` of road, straight-line distance scaled up
 * for real roads at a typical city speed. Mirrors the rider's ETA estimate so
 * both sides quote consistent times.
 */
export function driveMinutes(km: number): number {
  return Math.max(1, Math.round(((km * 1.3) / 26) * 60));
}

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

/**
 * Like `getRoute`, but also returns the turn-by-turn steps so the trip screens
 * can show a live "Turn left here" directions card + full list. Metric units so
 * distances read in m/km. Returns empty arrays (never throws) when we can't get
 * directions — callers fall back to a straight line and hide the card.
 */
export async function getRouteWithSteps(
  origin: LatLng,
  dest: LatLng,
): Promise<{ points: LatLng[]; steps: TurnStep[] }> {
  const empty = { points: [] as LatLng[], steps: [] as TurnStep[] };
  if (!GOOGLE_KEY) return empty;
  const url =
    `${MAPS}/directions/json?mode=driving&units=metric` +
    `&origin=${origin.latitude},${origin.longitude}` +
    `&destination=${dest.latitude},${dest.longitude}` +
    `&key=${GOOGLE_KEY}`;
  try {
    const res = await fetch(url);
    if (!res.ok) return empty;
    const data = (await res.json()) as {
      status?: string;
      routes?: Array<{
        overview_polyline?: { points?: string };
        legs?: Array<{
          steps?: Array<{
            html_instructions?: string;
            maneuver?: string;
            distance?: { text?: string };
          }>;
        }>;
      }>;
    };
    const route = data.status === 'OK' ? data.routes?.[0] : undefined;
    if (!route) return empty;
    const points = route.overview_polyline?.points
      ? decodePolyline(route.overview_polyline.points)
      : [];
    const steps: TurnStep[] = (route.legs ?? []).flatMap((leg) =>
      (leg.steps ?? []).map((s) => ({
        instruction: stripHtml(s.html_instructions ?? ''),
        distanceText: s.distance?.text ?? '',
        maneuver: s.maneuver ?? '',
      })),
    );
    return { points, steps };
  } catch {
    return empty;
  }
}

// Google returns step instructions as HTML ("Turn <b>right</b> onto <b>Main
// St</b>"). Flatten to plain text for our own card/list styling.
function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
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
