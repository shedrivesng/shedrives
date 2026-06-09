// Driver lookups for the rider side. Until real matching exists (Phase 3), the
// booking flow uses a single seeded "demo" driver — the first driver profile —
// so the rider experience is complete end-to-end.
import { supabase } from './client';

export type DemoDriver = {
  id: string;
  name: string;
  rating: number | null;
  avatar_url: string | null;
  vehicle: {
    manufacturer: string | null;
    model: string | null;
    color: string | null;
    plate: string | null;
    year: number | null;
  } | null;
};

/** The demo driver (first driver profile) + their vehicle, or null if none. */
export async function getDemoDriver(): Promise<DemoDriver | null> {
  const { data: driver, error } = await supabase
    .from('profiles')
    .select('id, full_name, rating, avatar_url')
    .eq('role', 'driver')
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  if (!driver) return null;

  const { data: vehicle } = await supabase
    .from('vehicles')
    .select('manufacturer, model, color, plate, year')
    .eq('driver_id', driver.id)
    .limit(1)
    .maybeSingle();

  return {
    id: driver.id,
    name: driver.full_name ?? 'Driver',
    rating: driver.rating,
    avatar_url: driver.avatar_url,
    vehicle: vehicle ?? null,
  };
}
