// Location + place search for the rider app — a SINGLE provider: Google.
//
// - Device GPS (expo-location) gives the rider's current pickup point.
// - Google Places powers "Where to?" autocomplete; Google Geocoding turns
//   coordinates into a readable address; Google Directions draws the route.
//   One key does it all — set it as EXPO_PUBLIC_GOOGLE_PLACES_KEY (the same key
//   that renders the map tiles in app.json). Enable these APIs on it in Google
//   Cloud: Places API, Geocoding API, Directions API.
import * as Location from 'expo-location';

const GOOGLE_KEY = process.env.EXPO_PUBLIC_GOOGLE_PLACES_KEY;
const PLACES = 'https://maps.googleapis.com/maps/api';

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
  // Google place_id — used to resolve coordinates via resolvePlace().
  id: string;
  // Short label, e.g. "Garden City Mall".
  name: string;
  // Full address line.
  address: string;
  // Icon derived from the place's category (airport, restaurant, …).
  icon: PlaceIcon;
  // 0/0 until resolvePlace() fills them in — Autocomplete doesn't return coords.
  latitude: number;
  longitude: number;
};

// Map Google Place `types` to an icon (types come ordered most→least specific).
function iconForTypes(types: string[] = []): PlaceIcon {
  const t = new Set(types);
  if (t.has('airport')) return 'airplane-outline';
  if (t.has('restaurant') || t.has('cafe') || t.has('bar') || t.has('food')) return 'restaurant-outline';
  if (t.has('hospital') || t.has('pharmacy') || t.has('doctor') || t.has('health')) return 'medkit-outline';
  if (t.has('school') || t.has('university') || t.has('primary_school') || t.has('secondary_school'))
    return 'school-outline';
  if (t.has('bank') || t.has('atm') || t.has('finance')) return 'card-outline';
  if (t.has('place_of_worship') || t.has('church') || t.has('mosque')) return 'business-outline';
  if (t.has('gym') || t.has('stadium')) return 'fitness-outline';
  if (t.has('shopping_mall') || t.has('supermarket') || t.has('department_store')) return 'bag-handle-outline';
  if (t.has('store') || t.has('shop')) return 'storefront-outline';
  if (t.has('park')) return 'leaf-outline';
  if (t.has('lodging') || t.has('hotel')) return 'bed-outline';
  if (t.has('route') || t.has('street_address')) return 'navigate-outline';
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
    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
  } catch {
    return null;
  }
}

function ensureKey(): string {
  if (!GOOGLE_KEY) {
    throw new Error(
      'Missing Google key. Add EXPO_PUBLIC_GOOGLE_PLACES_KEY to this app’s .env (see .env.example).',
    );
  }
  return GOOGLE_KEY;
}

// One Autocomplete "session" groups the keystrokes + the final Place Details
// call so Google bills them together. We start a token on the first search and
// burn it when the rider resolves a pick (or starts a fresh search).
let sessionToken: string | null = null;
function newToken(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/**
 * Autocomplete place search, biased to Nigeria. Returns [] for short queries.
 * Pass an AbortSignal so a newer keystroke can cancel an in-flight request.
 * NOTE: results have NO coordinates yet — call resolvePlace() on the chosen one.
 */
export async function searchPlaces(query: string, signal?: AbortSignal): Promise<PlaceSuggestion[]> {
  const q = query.trim();
  if (q.length < 3) return [];
  const key = ensureKey();
  if (!sessionToken) sessionToken = newToken();
  const url =
    `${PLACES}/place/autocomplete/json?input=${encodeURIComponent(q)}&key=${key}` +
    `&components=country:ng&language=en&sessiontoken=${sessionToken}`;

  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error('Could not search places. Please try again.');
  const data = (await res.json()) as {
    status: string;
    predictions?: Array<{
      place_id: string;
      description: string;
      structured_formatting?: { main_text?: string };
      types?: string[];
    }>;
  };
  // ZERO_RESULTS is a normal empty list, not an error.
  if (data.status === 'ZERO_RESULTS') return [];
  if (data.status !== 'OK') throw new Error('Could not search places. Please try again.');

  return (data.predictions ?? []).map((p) => ({
    id: p.place_id,
    name: p.structured_formatting?.main_text || p.description.split(',')[0],
    address: p.description,
    icon: iconForTypes(p.types),
    latitude: 0,
    longitude: 0,
  }));
}

/**
 * Fill in the coordinates for a chosen suggestion via Place Details. Closes the
 * current Autocomplete billing session. Returns the suggestion with real coords
 * (falls back to the original if the lookup fails).
 */
export async function resolvePlace<
  T extends { id: string; address: string; latitude: number; longitude: number },
>(place: T): Promise<T> {
  const key = ensureKey();
  const token = sessionToken;
  sessionToken = null; // session ends once a pick is resolved
  const url =
    `${PLACES}/place/details/json?place_id=${place.id}&key=${key}` +
    `&fields=geometry,formatted_address,name${token ? `&sessiontoken=${token}` : ''}`;
  try {
    const res = await fetch(url);
    if (!res.ok) return place;
    const data = (await res.json()) as {
      status: string;
      result?: {
        geometry?: { location?: { lat: number; lng: number } };
        formatted_address?: string;
      };
    };
    const loc = data.result?.geometry?.location;
    if (data.status !== 'OK' || !loc) return place;
    return {
      ...place,
      address: data.result?.formatted_address ?? place.address,
      latitude: loc.lat,
      longitude: loc.lng,
    };
  } catch {
    return place;
  }
}

/**
 * Road-following route between two points via the Google Directions API.
 * Returns the decoded path as an array of points, or null if we can't get one
 * (no key, network error, no route) — callers should fall back to a straight
 * line in that case.
 */
export async function getRoute(origin: LatLng, dest: LatLng): Promise<LatLng[] | null> {
  if (!GOOGLE_KEY) return null;
  const url =
    `${PLACES}/directions/json` +
    `?origin=${origin.latitude},${origin.longitude}` +
    `&destination=${dest.latitude},${dest.longitude}` +
    `&mode=driving&key=${GOOGLE_KEY}`;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      routes?: Array<{ overview_polyline?: { points?: string } }>;
    };
    const encoded = data.routes?.[0]?.overview_polyline?.points;
    return encoded ? decodePolyline(encoded) : null;
  } catch {
    return null;
  }
}

// Decode a Google "encoded polyline" string into lat/lng points.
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
  const url = `${PLACES}/geocode/json?latlng=${coord.latitude},${coord.longitude}&key=${key}`;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      status: string;
      results?: Array<{ formatted_address?: string }>;
    };
    if (data.status !== 'OK') return null;
    return data.results?.[0]?.formatted_address ?? null;
  } catch {
    return null;
  }
}
