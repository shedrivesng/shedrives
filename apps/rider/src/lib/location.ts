// Location + place search for the rider app.
//
// - Device GPS (expo-location) gives the rider's current pickup point.
// - LocationIQ powers "Where to?" autocomplete, reverse-geocoding (coords →
//   address) and the road-following route line. One key does it all — set it as
//   EXPO_PUBLIC_LOCATIONIQ_KEY in this app's .env (see .env.example).
//   (Map TILES are rendered separately by Google via app.json — unrelated key.)
import * as Location from 'expo-location';

const LIQ_KEY = process.env.EXPO_PUBLIC_LOCATIONIQ_KEY;
const LIQ = 'https://us1.locationiq.com/v1';

export type LatLng = { latitude: number; longitude: number };

// Ionicons name — kept loose so callers don't need the icon font's union type.
export type PlaceIcon =
  | 'airplane-outline'
  | 'restaurant-outline'
  | 'medkit-outline'
  | 'school-outline'
  | 'card-outline'
  | 'business-outline'
  | 'fitness-outline'
  | 'bag-handle-outline'
  | 'storefront-outline'
  | 'leaf-outline'
  | 'bed-outline'
  | 'navigate-outline'
  | 'location-outline';

export type PlaceSuggestion = {
  // LocationIQ place_id.
  id: string;
  // Short label, e.g. "Garden City Mall".
  name: string;
  // Full address line.
  address: string;
  // Icon derived from the place's category (airport, restaurant, …).
  icon: PlaceIcon;
  // LocationIQ returns coordinates with each suggestion (unlike Google), so
  // these are already real — resolvePlace() is a no-op kept for compatibility.
  latitude: number;
  longitude: number;
};

// Map a LocationIQ place `type`/`class` to an icon.
function iconForType(type = '', klass = ''): PlaceIcon {
  const t = `${type} ${klass}`;
  const has = (...words: string[]) => words.some((w) => t.includes(w));
  if (has('aerodrome', 'aeroway', 'airport')) return 'airplane-outline';
  if (has('restaurant', 'cafe', 'bar', 'fast_food', 'food', 'pub')) return 'restaurant-outline';
  if (has('hospital', 'clinic', 'pharmacy', 'doctors', 'health')) return 'medkit-outline';
  if (has('school', 'college', 'university', 'kindergarten')) return 'school-outline';
  if (has('bank', 'atm')) return 'card-outline';
  if (has('place_of_worship', 'church', 'mosque')) return 'business-outline';
  if (has('gym', 'fitness', 'stadium', 'sports')) return 'fitness-outline';
  if (has('mall', 'supermarket', 'department_store')) return 'bag-handle-outline';
  if (has('shop', 'store', 'convenience', 'commercial')) return 'storefront-outline';
  if (has('park', 'garden', 'leisure')) return 'leaf-outline';
  if (has('hotel', 'hostel', 'guest_house', 'motel', 'lodging')) return 'bed-outline';
  if (has('road', 'highway', 'residential', 'street')) return 'navigate-outline';
  return 'location-outline';
}

/**
 * Check whether foreground location is already granted WITHOUT prompting the
 * user. Used to decide if we still need to show the permission sheet.
 */
export async function hasLocationPermission(): Promise<boolean> {
  const { status } = await Location.getForegroundPermissionsAsync();
  return status === 'granted';
}

/**
 * Ask for permission and return the device's current position, or null if the
 * user declines or it can't be read. Caller decides what to do with null.
 */
export async function getCurrentLocation(): Promise<LatLng | null> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') return null;
  try {
    // High accuracy (GPS) so the pickup pin lands on the rider's actual street
    // rather than a neighbouring district — Balanced leans on wifi/cell and can
    // be 100m+ off (e.g. reading "Ogbogoro" while standing in Rumuokoro). GPS
    // can take a moment for its first fix, so race it against a timeout and fall
    // back to the last known position instead of hanging.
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

function ensureKey(): string {
  if (!LIQ_KEY) {
    throw new Error(
      'Missing LocationIQ key. Add EXPO_PUBLIC_LOCATIONIQ_KEY to this app’s .env (see .env.example).',
    );
  }
  return LIQ_KEY;
}

type AutocompleteItem = {
  place_id: string;
  lat: string;
  lon: string;
  display_place?: string;
  display_name?: string;
  display_address?: string;
  type?: string;
  class?: string;
};

/**
 * Autocomplete place search, biased to Nigeria. Returns [] for short queries.
 * Pass an AbortSignal so a newer keystroke can cancel an in-flight request.
 * Results already carry coordinates, so resolvePlace() is optional.
 */
export async function searchPlaces(query: string, signal?: AbortSignal): Promise<PlaceSuggestion[]> {
  const q = query.trim();
  if (q.length < 3) return [];
  const key = ensureKey();
  const url =
    `${LIQ}/autocomplete?key=${key}&q=${encodeURIComponent(q)}` +
    `&countrycodes=ng&limit=8&dedupe=1`;

  const res = await fetch(url, { signal });
  // LocationIQ returns 404 with an error body when there are simply no matches.
  if (res.status === 404) return [];
  if (!res.ok) throw new Error('Could not search places. Please try again.');

  const data = (await res.json()) as AutocompleteItem[] | { error: string };
  if (!Array.isArray(data)) return [];

  return data.map((p) => ({
    id: p.place_id,
    name: p.display_place || p.display_name?.split(',')[0] || 'Place',
    address: p.display_name ?? p.display_address ?? '',
    icon: iconForType(p.type, p.class),
    latitude: Number(p.lat),
    longitude: Number(p.lon),
  }));
}

/**
 * Kept for API compatibility with callers that resolve a chosen suggestion's
 * coordinates. LocationIQ autocomplete already returns real coords, so this is
 * a pass-through.
 */
export async function resolvePlace<
  T extends { id: string; address: string; latitude: number; longitude: number },
>(place: T): Promise<T> {
  return place;
}

/**
 * Road-following route between two points via the LocationIQ Directions API.
 * Returns the decoded path as an array of points, or null if we can't get one
 * (no key, network error, no route) — callers should fall back to a straight
 * line in that case.
 */
export async function getRoute(origin: LatLng, dest: LatLng): Promise<LatLng[] | null> {
  if (!LIQ_KEY) return null;
  const url =
    `${LIQ}/directions/driving/` +
    `${origin.longitude},${origin.latitude};${dest.longitude},${dest.latitude}` +
    `?key=${LIQ_KEY}&overview=full&geometries=polyline`;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      code?: string;
      routes?: Array<{ geometry?: string }>;
    };
    const encoded = data.routes?.[0]?.geometry;
    return data.code === 'Ok' && encoded ? decodePolyline(encoded) : null;
  } catch {
    return null;
  }
}

// Decode an "encoded polyline" string (precision 5) into lat/lng points.
// (Standard algorithm: https://developers.google.com/maps/documentation/utilities/polylinealgorithm)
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

/** Turn coordinates into a readable address (for the current-location pickup). */
export async function reverseGeocode(coord: LatLng): Promise<string | null> {
  const key = ensureKey();
  // zoom=18 asks for building/street-level detail (not the wider suburb), and
  // normalizeaddress tidies the returned components.
  const url =
    `${LIQ}/reverse?key=${key}&lat=${coord.latitude}&lon=${coord.longitude}` +
    `&format=json&zoom=18&normalizeaddress=1`;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = (await res.json()) as { display_name?: string };
    return data.display_name ?? null;
  } catch {
    return null;
  }
}
