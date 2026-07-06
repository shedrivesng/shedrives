// Driver lookups for the rider side. Real matching now exists, but a seeded
// "demo" driver (first driver profile) is kept as a SOLO-demo fallback so a
// rider with no live driver online can still complete a ride end-to-end.
import { supabase } from './client';
import type { Ride } from './rides';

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

/**
 * SOLO-DEMO FALLBACK: assign the demo driver to a still-unmatched request so a
 * rider with no live driver can keep going. Only touches a ride that's still
 * 'requested' (a real driver may have just claimed it). Returns the updated row,
 * or null if it was already matched / no demo driver exists.
 */
export async function assignDemoDriver(rideId: string): Promise<Ride | null> {
  const demo = await getDemoDriver();
  if (!demo) return null;

  const carModel = demo.vehicle
    ? [demo.vehicle.color, demo.vehicle.manufacturer, demo.vehicle.model]
        .filter(Boolean)
        .join(' ') || null
    : null;

  const { data, error } = await supabase
    .from('rides')
    .update({
      driver_id: demo.id,
      driver_name: demo.name,
      car_model: carModel,
      car_plate: demo.vehicle?.plate ?? null,
      status: 'accepted',
    })
    .eq('id', rideId)
    .eq('status', 'requested')
    .select('*')
    .maybeSingle();
  if (error) throw error;
  return (data as Ride) ?? null;
}
