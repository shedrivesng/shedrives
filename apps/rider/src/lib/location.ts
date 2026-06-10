// Location + place search for the rider app.
//
// - Device GPS (expo-location) gives the rider's current pickup point.
// - LocationIQ (free, OSM-based) powers "Where to?" autocomplete and turns
//   coordinates into a readable address (reverse geocode). Set the key in the
//   app's .env as EXPO_PUBLIC_LOCATIONIQ_KEY.
import * as Location from 'expo-location';

const LOCATIONIQ_KEY = process.env.EXPO_PUBLIC_LOCATIONIQ_KEY;
const BASE = 'https://us1.locationiq.com/v1';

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
  id: string;
  // Short label, e.g. "Garden City Mall".
  name: string;
  // Full address line.
  address: string;
  // Icon derived from the place's category (airport, restaurant, …).
  icon: PlaceIcon;
  latitude: number;
  longitude: number;
};

// Map a LocationIQ class/type to an icon. `class` is the broad category
// (amenity, shop, aeroway…) and `type` the specific one (restaurant, mall…).
function iconForPlace(klass?: string, type?: string): PlaceIcon {
  const t = (type ?? '').toLowerCase();
  const c = (klass ?? '').toLowerCase();
  if (c === 'aeroway' || t.includes('aerodrome') || t.includes('airport')) return 'airplane-outline';
  if (['restaurant', 'cafe', 'fast_food', 'bar', 'pub', 'food_court'].includes(t)) return 'restaurant-outline';
  if (['hospital', 'clinic', 'pharmacy', 'doctors'].includes(t)) return 'medkit-outline';
  if (['school', 'university', 'college', 'kindergarten'].includes(t)) return 'school-outline';
  if (['bank', 'atm', 'bureau_de_change'].includes(t)) return 'card-outline';
  if (t === 'place_of_worship' || t === 'church' || t === 'mosque') return 'business-outline';
  if (['gym', 'fitness_centre', 'sports_centre', 'stadium'].includes(t)) return 'fitness-outline';
  if (t === 'mall' || t === 'supermarket' || t === 'department_store') return 'bag-handle-outline';
  if (c === 'shop') return 'storefront-outline';
  if (c === 'leisure' || t === 'park' || t === 'garden') return 'leaf-outline';
  if (c === 'tourism' || ['hotel', 'motel', 'guest_house', 'hostel'].includes(t)) return 'bed-outline';
  if (c === 'highway' || c === 'road' || t === 'road' || t === 'street') return 'navigate-outline';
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
  if (!LOCATIONIQ_KEY) {
    throw new Error(
      'Missing LocationIQ key. Add EXPO_PUBLIC_LOCATIONIQ_KEY to this app’s .env (see .env.example).',
    );
  }
  return LOCATIONIQ_KEY;
}

/**
 * Autocomplete place search, biased to Nigeria. Returns [] for short queries.
 * Pass an AbortSignal so a newer keystroke can cancel an in-flight request.
 */
export async function searchPlaces(query: string, signal?: AbortSignal): Promise<PlaceSuggestion[]> {
  const q = query.trim();
  if (q.length < 3) return [];
  const key = ensureKey();
  const url =
    `${BASE}/autocomplete?key=${key}&q=${encodeURIComponent(q)}` +
    `&limit=6&countrycodes=ng&dedupe=1&normalizeaddress=1`;

  const res = await fetch(url, { signal });
  if (!res.ok) {
    // 404 = no matches for this query; treat as empty rather than an error.
    if (res.status === 404) return [];
    throw new Error('Could not search places. Please try again.');
  }
  const data = (await res.json()) as Array<{
    place_id: string;
    display_name: string;
    lat: string;
    lon: string;
    class?: string;
    type?: string;
    display_place?: string;
    address?: { name?: string; road?: string };
  }>;

  return data.map((r) => {
    const short = r.display_place || r.address?.name || r.address?.road || r.display_name.split(',')[0];
    return {
      id: r.place_id,
      name: short,
      address: r.display_name,
      icon: iconForPlace(r.class, r.type),
      latitude: Number(r.lat),
      longitude: Number(r.lon),
    };
  });
}

/** Turn coordinates into a readable address (for the current-location pickup). */
export async function reverseGeocode(coord: LatLng): Promise<string | null> {
  const key = ensureKey();
  const url = `${BASE}/reverse?key=${key}&lat=${coord.latitude}&lon=${coord.longitude}&format=json&normalizeaddress=1`;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = (await res.json()) as { display_name?: string };
    return data.display_name ?? null;
  } catch {
    return null;
  }
}
