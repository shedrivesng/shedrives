// Location + place search for the rider app.
//
// - Device GPS (expo-location) gives the rider's current pickup point.
// - Google Maps Platform powers "Where to?" autocomplete (Places API New),
//   coordinate lookup for a chosen place (Place Details), reverse-geocoding
//   (Geocoding API) and the road-following route line (Directions API). One key
//   does it all — set it as EXPO_PUBLIC_GOOGLE_PLACES_KEY in this app's .env (see
//   .env.example). It is the SAME billing project as the map TILES key in
//   app.json, but should be a SEPARATE, API-restricted key (these web-service
//   calls can't be locked to the app the way the native tiles key can).
import * as Location from 'expo-location';

const GOOGLE_KEY = process.env.EXPO_PUBLIC_GOOGLE_PLACES_KEY;
const PLACES = 'https://places.googleapis.com/v1';
const MAPS = 'https://maps.googleapis.com/maps/api';

export type LatLng = { latitude: number; longitude: number };

// Places Autocomplete + Place Details are billed as ONE session when both calls
// share a session token. We mint a token at the first keystroke of a search,
// reuse it across the autocomplete requests, hand it to the Place Details call
// (resolvePlace), then drop it so the next search starts a fresh session.
let sessionToken: string | null = null;
function makeToken(): string {
  return 'xxxxxxxxxxxx4xxxyxxxxxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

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
  // Google place_id.
  id: string;
  // Short label, e.g. "Garden City Mall".
  name: string;
  // Full address line.
  address: string;
  // Icon derived from the place's category (airport, restaurant, …).
  icon: PlaceIcon;
  // Google autocomplete does NOT return coordinates — these come back as 0 and
  // are filled in by resolvePlace() (a Place Details call) when the user picks
  // this suggestion. Callers must resolvePlace() before using the coords.
  latitude: number;
  longitude: number;
};

// Map Google Place `types` (joined into a string) to an icon.
function iconForType(types = ''): PlaceIcon {
  const t = types.toLowerCase();
  const has = (...words: string[]) => words.some((w) => t.includes(w));
  if (has('airport', 'aerodrome')) return 'airplane-outline';
  if (has('restaurant', 'cafe', 'bar', 'meal', 'food', 'pub', 'bakery')) return 'restaurant-outline';
  if (has('hospital', 'clinic', 'pharmacy', 'doctor', 'health', 'dentist')) return 'medkit-outline';
  if (has('school', 'college', 'university', 'primary_school', 'secondary_school')) return 'school-outline';
  if (has('bank', 'atm', 'finance')) return 'card-outline';
  if (has('place_of_worship', 'church', 'mosque', 'synagogue')) return 'business-outline';
  if (has('gym', 'fitness', 'stadium', 'sports')) return 'fitness-outline';
  if (has('mall', 'supermarket', 'department_store')) return 'bag-handle-outline';
  if (has('store', 'shop', 'convenience', 'shopping')) return 'storefront-outline';
  if (has('park', 'garden', 'tourist', 'natural_feature')) return 'leaf-outline';
  if (has('hotel', 'hostel', 'guest_house', 'motel', 'lodging')) return 'bed-outline';
  if (has('route', 'street_address', 'intersection', 'premise')) return 'navigate-outline';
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
  if (!GOOGLE_KEY) {
    throw new Error(
      'Missing Google Maps key. Add EXPO_PUBLIC_GOOGLE_PLACES_KEY to this app’s .env (see .env.example).',
    );
  }
  return GOOGLE_KEY;
}

type AutocompletePrediction = {
  placePrediction?: {
    placeId: string;
    text?: { text?: string };
    structuredFormat?: { mainText?: { text?: string }; secondaryText?: { text?: string } };
    types?: string[];
  };
};

/**
 * Autocomplete place search (Google Places API New), biased to Nigeria. Returns
 * [] for short queries. Pass an AbortSignal so a newer keystroke can cancel an
 * in-flight request. Google does NOT return coordinates here — they come back
 * as 0; the caller resolvePlace()s the chosen suggestion to fill them in.
 */
export async function searchPlaces(query: string, signal?: AbortSignal): Promise<PlaceSuggestion[]> {
  const q = query.trim();
  if (q.length < 3) return [];
  const key = ensureKey();
  if (!sessionToken) sessionToken = makeToken();

  const res = await fetch(`${PLACES}/places:autocomplete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key },
    body: JSON.stringify({
      input: q,
      includedRegionCodes: ['ng'],
      sessionToken,
    }),
    signal,
  });
  if (!res.ok) throw new Error('Could not search places. Please try again.');

  const data = (await res.json()) as { suggestions?: AutocompletePrediction[] };
  const suggestions = data.suggestions ?? [];

  return suggestions
    .map((s) => s.placePrediction)
    .filter((p): p is NonNullable<typeof p> => Boolean(p?.placeId))
    .map((p) => ({
      id: p.placeId,
      name: p.structuredFormat?.mainText?.text || p.text?.text?.split(',')[0] || 'Place',
      address: p.text?.text ?? '',
      icon: iconForType((p.types ?? []).join(' ')),
      latitude: 0,
      longitude: 0,
    }));
}

/**
 * Resolve a chosen suggestion's real coordinates + canonical address via a
 * Google Place Details call. Reuses the autocomplete session token (so the pair
 * is billed as one session) then ends the session. Returns the place unchanged
 * if the lookup fails, so callers still get a usable address line.
 */
export async function resolvePlace<
  T extends { id: string; address: string; latitude: number; longitude: number },
>(place: T): Promise<T> {
  const key = GOOGLE_KEY;
  if (!key) return place;
  const token = sessionToken;
  sessionToken = null; // selecting a place ends the autocomplete session
  try {
    const url =
      `${PLACES}/places/${encodeURIComponent(place.id)}` +
      (token ? `?sessionToken=${token}` : '');
    const res = await fetch(url, {
      headers: { 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'location,formattedAddress' },
    });
    if (!res.ok) return place;
    const data = (await res.json()) as {
      location?: { latitude?: number; longitude?: number };
      formattedAddress?: string;
    };
    if (typeof data.location?.latitude !== 'number') return place;
    return {
      ...place,
      address: data.formattedAddress || place.address,
      latitude: data.location.latitude,
      longitude: data.location.longitude ?? 0,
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
  if (!GOOGLE_KEY) return null;
  const url =
    `${MAPS}/geocode/json?latlng=${coord.latitude},${coord.longitude}` +
    `&region=ng&key=${GOOGLE_KEY}`;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      status?: string;
      results?: Array<{ formatted_address?: string }>;
    };
    return data.status === 'OK' ? (data.results?.[0]?.formatted_address ?? null) : null;
  } catch {
    return null;
  }
}
