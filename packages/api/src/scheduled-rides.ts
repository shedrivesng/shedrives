// Scheduled (future) rides CRUD. RLS scopes to the signed-in user. These are
// booking intents, not live trips — no driver is assigned yet. The app maps
// these flat rows to its richer view model (nested coords). At pickup time a
// pg_cron job (migration 0049) converts a scheduled ride into a real `rides`
// row and stamps `converted_ride_id`, after which it drops out of these lists.
import { supabase, getUserId } from './client';

export type ScheduledRideRow = {
  id: string;
  price: number;
  window_label: string;
  day_group: string;
  // The real pickup timestamp (ISO). Null on legacy rows saved before we
  // persisted it — those never auto-convert (there's no time to fire on).
  scheduled_for: string | null;
  // Carried through so the converted live ride is tier-correct and priced like
  // a normal booking (null on legacy rows).
  ride_type: string | null;
  rate_per_min: number | null;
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
  // Set by the activation job once this scheduled ride has become a live ride.
  converted_ride_id: string | null;
  created_at: string;
};

// A rider creates the booking; the driver is assigned later via claim and the
// live-ride link is stamped server-side, so neither comes from the create call.
export type NewScheduledRide = Omit<
  ScheduledRideRow,
  'id' | 'created_at' | 'driver_id' | 'converted_ride_id'
>;

/**
 * The signed-in user's scheduled rides, newest first. Excludes any that have
 * already gone live (converted_ride_id set) — those are now active/finished
 * trips, not upcoming bookings.
 */
export async function listScheduledRides(): Promise<ScheduledRideRow[]> {
  const { data, error } = await supabase
    .from('scheduled_rides')
    .select('*')
    .is('converted_ride_id', null)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as ScheduledRideRow[];
}

/**
 * All riders' scheduled rides, for the driver app to browse. RLS only returns
 * every row to users whose profile role is 'driver' (migration 0016); a rider
 * calling this still sees just their own. Excludes rides that have already gone
 * live (converted_ride_id set). Newest first.
 */
export async function listAllScheduledRides(): Promise<ScheduledRideRow[]> {
  const { data, error } = await supabase
    .from('scheduled_rides')
    .select('*')
    .is('converted_ride_id', null)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as ScheduledRideRow[];
}

/**
 * The driver's nearest confirmed scheduled ride whose pickup is within the next
 * `withinMinutes` (default 30) and hasn't gone live yet — drives the "upcoming
 * pickup" reminder + request-pause on the driver app. Overdue-but-not-yet-
 * converted rides (the brief gap before the minute-ly cron fires) still count,
 * bounded by a 6-hour floor so a forgotten booking never resurfaces.
 */
export async function getMyUpcomingScheduledRide(
  withinMinutes = 30,
): Promise<ScheduledRideRow | null> {
  const uid = await getUserId();
  if (!uid) return null;
  const now = Date.now();
  const upper = new Date(now + withinMinutes * 60000).toISOString();
  const floor = new Date(now - 6 * 60 * 60 * 1000).toISOString();
  const { data, error } = await supabase
    .from('scheduled_rides')
    .select('*')
    .eq('driver_id', uid)
    .is('converted_ride_id', null)
    .not('scheduled_for', 'is', null)
    .lte('scheduled_for', upper)
    .gte('scheduled_for', floor)
    .order('scheduled_for', { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return (data as ScheduledRideRow) ?? null;
}

export async function createScheduledRide(row: NewScheduledRide): Promise<ScheduledRideRow> {
  const uid = await getUserId();
  if (!uid) throw new Error('Not signed in.');

  const { data, error } = await supabase
    .from('scheduled_rides')
    .insert({ ...row, user_id: uid })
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
  const uid = await getUserId();
  if (!uid) throw new Error('Not signed in.');

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name')
    .eq('id', uid)
    .single();

  const { data, error } = await supabase
    .from('scheduled_rides')
    .update({ driver_id: uid, driver_name: profile?.full_name ?? 'Your driver' })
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
