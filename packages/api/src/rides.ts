// Trip records. A ride is created when the rider confirms (status
// 'in_progress'), then completed or cancelled at the end. The Rides tab lists
// the finished ones. RLS scopes everything to the signed-in rider.
import { supabase } from './client';

export type RideStatus = 'in_progress' | 'completed' | 'cancelled';

export type Ride = {
  id: string;
  rider_id: string;
  driver_id: string | null;
  ride_type: string | null;
  status: RideStatus;
  pickup: string | null;
  dropoff: string | null;
  pickup_lat: number | null;
  pickup_lng: number | null;
  dropoff_lat: number | null;
  dropoff_lng: number | null;
  fare: number;
  distance_km: number | null;
  duration_min: number | null;
  driver_name: string | null;
  car_model: string | null;
  cancel_reason: string | null;
  created_at: string;
  ended_at: string | null;
};

export type NewRide = {
  driver_id?: string | null;
  ride_type?: string | null;
  pickup?: string | null;
  dropoff?: string | null;
  pickup_lat?: number | null;
  pickup_lng?: number | null;
  dropoff_lat?: number | null;
  dropoff_lng?: number | null;
  fare: number;
  distance_km?: number | null;
  duration_min?: number | null;
  driver_name?: string | null;
  car_model?: string | null;
};

/** Create an in-progress ride and return its row. */
export async function createRide(input: NewRide): Promise<Ride> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('Not signed in.');

  const { data, error } = await supabase
    .from('rides')
    .insert({ ...input, rider_id: auth.user.id, status: 'in_progress' })
    .select('*')
    .single();
  if (error) throw error;
  return data as Ride;
}

/** Mark a ride completed. */
export async function completeRide(id: string): Promise<void> {
  const { error } = await supabase
    .from('rides')
    .update({ status: 'completed', ended_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw error;
}

/** Mark a ride cancelled, optionally recording the reason. */
export async function cancelRide(id: string, reason?: string): Promise<void> {
  const { error } = await supabase
    .from('rides')
    .update({ status: 'cancelled', cancel_reason: reason ?? null, ended_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw error;
}

/** Finished rides (completed + cancelled) for the Rides tab, newest first. */
export async function listMyRides(): Promise<Ride[]> {
  const { data, error } = await supabase
    .from('rides')
    .select('*')
    .in('status', ['completed', 'cancelled'])
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Ride[];
}

/** A single ride by id (for the detail screen). */
export async function getRide(id: string): Promise<Ride | null> {
  const { data, error } = await supabase.from('rides').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return (data as Ride) ?? null;
}
