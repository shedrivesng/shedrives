// Scheduled (future) rides CRUD. RLS scopes to the signed-in user. These are
// booking intents, not live trips — no driver is assigned yet. The app maps
// these flat rows to its richer view model (nested coords).
import { supabase } from './client';

export type ScheduledRideRow = {
  id: string;
  price: number;
  window_label: string;
  day_group: string;
  distance_km: number | null;
  duration_min: number | null;
  pickup: string;
  dropoff: string;
  driver_name: string | null;
  driver_id: string | null;
  pickup_lat: number | null;
  pickup_lng: number | null;
  dropoff_lat: number | null;
  dropoff_lng: number | null;
  created_at: string;
};

// A rider creates the booking; the driver is assigned later via claim, so
// driver_id never comes from the create call.
export type NewScheduledRide = Omit<ScheduledRideRow, 'id' | 'created_at' | 'driver_id'>;

/** The signed-in user's scheduled rides, newest first. */
export async function listScheduledRides(): Promise<ScheduledRideRow[]> {
  const { data, error } = await supabase
    .from('scheduled_rides')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as ScheduledRideRow[];
}

/**
 * All riders' scheduled rides, for the driver app to browse. RLS only returns
 * every row to users whose profile role is 'driver' (migration 0016); a rider
 * calling this still sees just their own. Newest first.
 */
export async function listAllScheduledRides(): Promise<ScheduledRideRow[]> {
  const { data, error } = await supabase
    .from('scheduled_rides')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as ScheduledRideRow[];
}

export async function createScheduledRide(row: NewScheduledRide): Promise<ScheduledRideRow> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('Not signed in.');

  const { data, error } = await supabase
    .from('scheduled_rides')
    .insert({ ...row, user_id: auth.user.id })
    .select('*')
    .single();
  if (error) throw error;
  return data as ScheduledRideRow;
}

/**
 * A driver claims an as-yet-unassigned scheduled ride, stamping their id and
 * display name onto it so the rider sees who's coming. The `.is('driver_id',
 * null)` guard (mirrored by the RLS claim policy in migration 0017) makes this
 * a safe race: if another driver claimed it a moment earlier, the update matches
 * no row and we return null instead of overwriting them.
 */
export async function claimScheduledRide(id: string): Promise<ScheduledRideRow | null> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('Not signed in.');

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name')
    .eq('id', auth.user.id)
    .single();

  const { data, error } = await supabase
    .from('scheduled_rides')
    .update({ driver_id: auth.user.id, driver_name: profile?.full_name ?? 'Your driver' })
    .eq('id', id)
    .is('driver_id', null)
    .select('*')
    .maybeSingle();
  if (error) throw error;
  return (data as ScheduledRideRow) ?? null;
}

export async function deleteScheduledRide(id: string): Promise<void> {
  const { error } = await supabase.from('scheduled_rides').delete().eq('id', id);
  if (error) throw error;
}
