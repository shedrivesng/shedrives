// Shared place autocomplete used by both apps (KYC home-address dropdown, and
// reusable anywhere a typed address must resolve to a real, coordinate-backed
// place rather than free text).
//
// Provider: Google Maps Platform — Places API (New) for autocomplete + Place
// Details, biased to Nigeria. It's isolated behind `searchPlaces` /
// `resolvePlace` / `PlaceSuggestion` so callers (AddressAutocomplete, etc.)
// don't change if the provider ever changes again. The key is read per-app from
// EXPO_PUBLIC_GOOGLE_PLACES_KEY (add it to each app's .env — see .env.example).
//
// KYC only stores the chosen address TEXT (no coordinates), so it relies on
// `searchPlaces` alone. `resolvePlace` is provided for callers that also need
// the real coordinates of the picked place (Google autocomplete doesn't return
// them inline — a Place Details call does).

const GOOGLE_KEY = process.env.EXPO_PUBLIC_GOOGLE_PLACES_KEY;
const PLACES = 'https://places.googleapis.com/v1';

// Autocomplete + Place Details are billed as one session when they share a
// token. Mint at the first keystroke, reuse across the search, hand to
// resolvePlace, then drop so the next search is a fresh session.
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
  // Full address line — what we store as the user's home address.
  address: string;
  // Icon derived from the place's category (airport, restaurant, …).
  icon: PlaceIcon;
  // Google autocomplete does NOT return coordinates — these come back as 0 and
  // are filled in by resolvePlace() when a caller needs the real location.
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

type AutocompletePrediction = {
  placePrediction?: {
    placeId: string;
    text?: { text?: string };
    structuredFormat?: { mainText?: { text?: string }; secondaryText?: { text?: string } };
    types?: string[];
  };
};

/** True when a provider key is configured — callers can hide the dropdown. */
export function isPlaceSearchConfigured(): boolean {
  return Boolean(GOOGLE_KEY);
}

/**
 * Autocomplete place search (Google Places API New), biased to Nigeria. Returns
 * [] for short queries or when no key is configured (so the field still works
 * as a plain text input). Pass an AbortSignal so a newer keystroke can cancel an
 * in-flight request. Coordinates come back as 0 — resolvePlace() to fill them.
 */
export async function searchPlaces(
  query: string,
  signal?: AbortSignal,
): Promise<PlaceSuggestion[]> {
  const q = query.trim();
  if (q.length < 3 || !GOOGLE_KEY) return [];
  if (!sessionToken) sessionToken = makeToken();

  const res = await fetch(`${PLACES}/places:autocomplete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': GOOGLE_KEY },
    body: JSON.stringify({ input: q, includedRegionCodes: ['ng'], sessionToken }),
    signal,
  });
  if (!res.ok) throw new Error('Could not search addresses. Please try again.');

  const data = (await res.json()) as { suggestions?: AutocompletePrediction[] };
  return (data.suggestions ?? [])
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
 * bills as one session) then ends the session. Returns the place unchanged if
 * the lookup fails, so callers still get a usable address line.
 */
export async function resolvePlace<
  T extends { id: string; address: string; latitude: number; longitude: number },
>(place: T): Promise<T> {
  if (!GOOGLE_KEY) return place;
  const token = sessionToken;
  sessionToken = null;
  try {
    const url =
      `${PLACES}/places/${encodeURIComponent(place.id)}` +
      (token ? `?sessionToken=${token}` : '');
    const res = await fetch(url, {
      headers: { 'X-Goog-Api-Key': GOOGLE_KEY, 'X-Goog-FieldMask': 'location,formattedAddress' },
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
