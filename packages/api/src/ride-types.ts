// The catalog of ride tiers (SheGo, SheComfort, SheElite) shown in the booking
// and schedule flows. Read-only for clients; seeded via migration 0008.
import { supabase } from './client';

export type RideType = {
  id: string;
  name: string;
  description: string | null;
  icon: string | null; // Ionicons name
  base_price: number; // naira — fallback estimate when distance is unknown
  surcharge: number; // flat per-tier amount added on top of the per-minute fare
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
