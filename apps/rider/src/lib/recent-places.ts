// Recently chosen destinations, persisted on the device. We only ever store
// places the rider actually picked — there are no seeded/fake recents.
import AsyncStorage from '@react-native-async-storage/async-storage';

export type RecentPlace = {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
};

const KEY = 'rider.recentPlaces.v1';
const MAX = 8;

export async function getRecentPlaces(): Promise<RecentPlace[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as RecentPlace[]) : [];
  } catch {
    return [];
  }
}

/** Add a freshly-picked place to the top (dedup by address), keep newest MAX. */
export async function addRecentPlace(place: RecentPlace): Promise<RecentPlace[]> {
  const current = await getRecentPlaces();
  const deduped = current.filter((p) => p.address !== place.address);
  const next = [place, ...deduped].slice(0, MAX);
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore write failures — recents are a convenience, not critical */
  }
  return next;
}

export async function removeRecentPlace(id: string): Promise<RecentPlace[]> {
  const current = await getRecentPlaces();
  const next = current.filter((p) => p.id !== id);
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  return next;
}
