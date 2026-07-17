// The ride-tier catalog rarely changes within a session, so cache it once and
// reuse it to turn a ride's `ride_type` id into a readable tier name (SheGo,
// SheComfort, SheElite) for the Trip Radar cards + confirmation screen.
import { listRideTypes, type RideType } from '@shedrives/api';

let cache: RideType[] | null = null;

export async function getRideTypesCached(): Promise<RideType[]> {
  if (cache) return cache;
  cache = await listRideTypes();
  return cache;
}

/** Tier name for a ride's `ride_type` id, or a neutral fallback. */
export function tierNameFrom(list: RideType[], id: string | null): string {
  return list.find((t) => t.id === id)?.name ?? 'Standard';
}
