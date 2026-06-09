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
  pickup_lat: number | null;
  pickup_lng: number | null;
  dropoff_lat: number | null;
  dropoff_lng: number | null;
  created_at: string;
};

export type NewScheduledRide = Omit<ScheduledRideRow, 'id' | 'created_at'>;

/** The signed-in user's scheduled rides, newest first. */
export async function listScheduledRides(): Promise<ScheduledRideRow[]> {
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

export async function deleteScheduledRide(id: string): Promise<void> {
  const { error } = await supabase.from('scheduled_rides').delete().eq('id', id);
  if (error) throw error;
}
