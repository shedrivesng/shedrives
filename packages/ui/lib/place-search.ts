// Shared place autocomplete used by both apps (KYC home-address dropdown, and
// reusable anywhere a typed address must resolve to a real, coordinate-backed
// place rather than free text).
//
// Provider seam: today this is LocationIQ (OpenStreetMap data), biased to
// Nigeria. It's deliberately isolated behind `searchPlaces` + `PlaceSuggestion`
// so we can swap to Google Places later by rewriting only this file — callers
// (AddressAutocomplete, etc.) don't change. The key is read per-app from
// EXPO_PUBLIC_LOCATIONIQ_KEY (rider already sets it; add it to apps/driver/.env).
//
// NOTE: this mirrors apps/rider/src/lib/location.ts's searchPlaces so the rider
// app's "Where to?" flow and this shared address field behave identically. When
// the provider changes, update both (or migrate rider's location.ts to import
// from here).

const LIQ_KEY = process.env.EXPO_PUBLIC_LOCATIONIQ_KEY;
const LIQ = 'https://us1.locationiq.com/v1';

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
  // Provider place id.
  id: string;
  // Short label, e.g. "Garden City Mall".
  name: string;
  // Full address line — what we store as the user's home address.
  address: string;
  // Icon derived from the place's category (airport, restaurant, …).
  icon: PlaceIcon;
  // The chosen place's real coordinates (LocationIQ returns these inline).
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

/** True when a provider key is configured — callers can hide the dropdown. */
export function isPlaceSearchConfigured(): boolean {
  return Boolean(LIQ_KEY);
}

/**
 * Autocomplete place search, biased to Nigeria. Returns [] for short queries or
 * when no key is configured (so the field still works as a plain text input).
 * Pass an AbortSignal so a newer keystroke can cancel an in-flight request.
 */
export async function searchPlaces(
  query: string,
  signal?: AbortSignal,
): Promise<PlaceSuggestion[]> {
  const q = query.trim();
  if (q.length < 3 || !LIQ_KEY) return [];

  const url =
    `${LIQ}/autocomplete?key=${LIQ_KEY}&q=${encodeURIComponent(q)}` +
    `&countrycodes=ng&limit=6&dedupe=1`;

  const res = await fetch(url, { signal });
  // LocationIQ returns 404 with an error body when there are simply no matches.
  if (res.status === 404) return [];
  if (!res.ok) throw new Error('Could not search addresses. Please try again.');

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
