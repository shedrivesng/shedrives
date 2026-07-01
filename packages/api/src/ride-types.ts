// The catalog of ride tiers (SheGo, SheComfort, SheElite) shown in the booking
// and schedule flows. Read-only for clients; seeded via migration 0008.
import { supabase } from './client';

export type RideType = {
  id: string;
  name: string;
  description: string | null;
  icon: string | null; // Ionicons name (legacy; the apps now show tier images)
  per_minute: number; // naira charged per ride-minute - source of truth for fares
  base_price: number; // naira - fallback estimate when distance is unknown
  surcharge: number; // retired flat per-tier amount (kept at 0); see per_minute
  wait_mins: number | null;
  sort_order: number;
  active: boolean;
};

/** Active ride tiers, in display order. */
export async function listRideTypes(): Promise<RideType[]> {
  const { data, error } = await supabase
    .from('ride_types')
    .select('*')
    .eq('active', true)
    .order('sort_order', { ascending: true });
  if (error) throw error;
  return (data ?? []) as RideType[];
}

/**
 * ride_type ids that currently have at least one verified, active driver. Used
 * on the rider side to suggest switching tiers when no driver takes the rider's
 * chosen tier. Granularity is "this tier has drivers", not live presence (the
 * app has no persistent online/near-me signal to query).
 */
export async function listTiersWithDrivers(): Promise<string[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('ride_type_id')
    .eq('role', 'driver')
    .eq('verification_status', 'verified')
    .eq('is_active', true)
    .not('ride_type_id', 'is', null);
  if (error) throw error;
  const ids = new Set<string>();
  for (const r of (data ?? []) as { ride_type_id: string | null }[]) {
    if (r.ride_type_id) ids.add(r.ride_type_id);
  }
  return [...ids];
}

/**
 * The signed-in driver's assigned ride tier, or null if a super admin hasn't
 * assigned one yet. Reads the FK on their own profile and embeds the catalog
 * row in a single query.
 */
export async function getMyRideType(): Promise<RideType | null> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select('ride_type:ride_types(*)')
    .eq('id', auth.user.id)
    .single();
  if (error) throw error;

  // The to-one FK embed comes back as an object (or null when unset); some
  // client versions type/return it as a one-element array, so normalise both.
  const embed = (data as unknown as {
    ride_type: RideType | RideType[] | null;
  } | null)?.ride_type;
  const rideType = Array.isArray(embed) ? (embed[0] ?? null) : embed;
  return rideType ?? null;
}
