// Trip records and the ride lifecycle. A rider creates a 'requested' ride (no
// driver); a driver claims it (accepted), marks arrival, starts it
// (in_progress), then completes it. Either side can cancel. RLS scopes each
// query to the rider who owns the row or the driver who claimed it.
import { supabase, getUserId } from './client';

export type RideStatus =
  | 'requested'
  | 'accepted'
  | 'arrived'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type Ride = {
  id: string;
  rider_id: string;
  rider_name: string | null;
  rider_phone: string | null;
  rider_avatar_url: string | null;
  driver_id: string | null;
  ride_type: string | null;
  rate_per_min: number | null; // per-minute rate locked in at booking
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
  // How the rider chose to pay the driver for this ride (SheDrives takes no money).
  payment_method: 'cash' | 'transfer';
  driver_name: string | null;
  driver_phone: string | null;
  driver_avatar_url: string | null;
  // Driver payout account, snapshotted at accept time (RLS hides the driver's
  // profile from the rider). Shown on the rider's ride summary to transfer to.
  driver_bank_name: string | null;
  driver_account_number: string | null;
  driver_account_name: string | null;
  car_model: string | null;
  // Plate number, snapshotted at accept time so the rider can identify the car.
  car_plate: string | null;
  cancel_reason: string | null;
  // Driver's live position, refreshed by the driver app while the ride is active
  // so the rider can watch the car approach (and see a real distance/ETA).
  driver_lat: number | null;
  driver_lng: number | null;
  driver_location_at: string | null;
  // Rider's quick note to the driver ("I'm by the blue gate"), shown on the
  // driver's active ride.
  pickup_notes: string | null;
  created_at: string;
  started_at: string | null; // stamped when the driver starts the trip
  ended_at: string | null;
};

export type NewRide = {
  ride_type?: string | null;
  rate_per_min?: number | null;
  pickup?: string | null;
  dropoff?: string | null;
  pickup_lat?: number | null;
  pickup_lng?: number | null;
  dropoff_lat?: number | null;
  dropoff_lng?: number | null;
  fare: number;
  distance_km?: number | null;
  duration_min?: number | null;
  payment_method?: 'cash' | 'transfer';
};

// Active (not yet finished) statuses, shared by the "current ride" lookups.
const ACTIVE_STATUSES: RideStatus[] = ['requested', 'accepted', 'arrived', 'in_progress'];

/**
 * Create an OPEN ride request (status 'requested', no driver yet). The rider's
 * name is denormalized onto the row so the driver's request card can show it.
 */
export async function createRide(input: NewRide): Promise<Ride> {
  const uid = await getUserId();
  if (!uid) throw new Error('Not signed in.');

  const { data: me } = await supabase
    .from('profiles')
    .select('full_name, phone, avatar_url')
    .eq('id', uid)
    .single();

  const { data, error } = await supabase
    .from('rides')
    .insert({
      ride_type: input.ride_type ?? null,
      rate_per_min: input.rate_per_min ?? null,
      pickup: input.pickup ?? null,
      dropoff: input.dropoff ?? null,
      pickup_lat: input.pickup_lat ?? null,
      pickup_lng: input.pickup_lng ?? null,
      dropoff_lat: input.dropoff_lat ?? null,
      dropoff_lng: input.dropoff_lng ?? null,
      fare: input.fare,
      distance_km: input.distance_km ?? null,
      duration_min: input.duration_min ?? null,
      payment_method: input.payment_method ?? 'cash',
      rider_id: uid,
      rider_name: me?.full_name ?? null,
      rider_phone: me?.phone ?? null,
      rider_avatar_url: me?.avatar_url ?? null,
      status: 'requested',
      driver_id: null,
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as Ride;
}

/**
 * Open ride requests a driver can accept (unclaimed), newest first. Tier-locked:
 * a driver only sees requests for the ride tier they've been assigned
 * (profiles.ride_type_id, set by a super admin at approval). A driver without an
 * assigned tier (legacy / not yet approved) still sees everything, so they're
 * never silently starved of rides.
 */
export async function listAvailableRequests(): Promise<Ride[]> {
  const uid = await getUserId();
  let rideTypeId: string | null = null;
  if (uid) {
    const { data: prof } = await supabase
      .from('profiles')
      .select('ride_type_id')
      .eq('id', uid)
      .single();
    rideTypeId = prof?.ride_type_id ?? null;
  }

  let query = supabase
    .from('rides')
    .select('*')
    .eq('status', 'requested')
    .is('driver_id', null)
    .order('created_at', { ascending: false });
  if (rideTypeId) query = query.eq('ride_type', rideTypeId);

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as Ride[];
}

/**
 * Claim an open request as the signed-in driver. Denormalizes the driver's name
 * and car so the rider sees who's coming. Guards against two drivers grabbing
 * the same ride (the WHERE only matches an unclaimed 'requested' row).
 */
export async function acceptRide(id: string): Promise<Ride> {
  const uid = await getUserId();
  if (!uid) throw new Error('Not signed in.');

  const [{ data: prof }, { data: veh }] = await Promise.all([
    supabase
      .from('profiles')
      .select('full_name, phone, avatar_url, payout_bank_name, payout_account_number, payout_account_name')
      .eq('id', uid)
      .single(),
    supabase
      .from('vehicles')
      .select('manufacturer, model, color, plate')
      .eq('driver_id', uid)
      .maybeSingle(),
  ]);
  const carModel = veh
    ? [veh.color, veh.manufacturer, veh.model].filter(Boolean).join(' ') || null
    : null;

  const { data, error } = await supabase
    .from('rides')
    .update({
      driver_id: uid,
      status: 'accepted',
      driver_name: prof?.full_name ?? null,
      driver_phone: prof?.phone ?? null,
      driver_avatar_url: prof?.avatar_url ?? null,
      driver_bank_name: prof?.payout_bank_name ?? null,
      driver_account_number: prof?.payout_account_number ?? null,
      driver_account_name: prof?.payout_account_name ?? null,
      car_model: carModel,
      car_plate: veh?.plate ?? null,
    })
    .eq('id', id)
    .eq('status', 'requested')
    .is('driver_id', null)
    .select('*')
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('This ride was just taken by another driver.');
  return data as Ride;
}

/** Driver marks they've reached the pickup point. */
export async function markArrived(id: string): Promise<void> {
  const { error } = await supabase.from('rides').update({ status: 'arrived' }).eq('id', id);
  if (error) throw error;
}

/** Driver starts the trip. Stamps `started_at` so the rider's live fare can run. */
export async function startRide(id: string): Promise<void> {
  const { error } = await supabase
    .from('rides')
    .update({ status: 'in_progress', started_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw error;
}

/**
 * Publish the driver's live position onto the ride so the rider can watch the
 * car approach. Called every few seconds by the driver app while the ride is
 * active. Best-effort: RLS only lets the claiming driver write their own ride.
 */
export async function updateDriverLocation(
  id: string,
  coord: { latitude: number; longitude: number },
): Promise<void> {
  const { error } = await supabase
    .from('rides')
    .update({
      driver_lat: coord.latitude,
      driver_lng: coord.longitude,
      driver_location_at: new Date().toISOString(),
    })
    .eq('id', id);
  if (error) throw error;
}

/**
 * Rider moves the pickup point while the request is still open. The WHERE
 * guards the status so an edit can never land after a driver has accepted and
 * is already navigating to the old pickup. Returns the updated row, or null if
 * the ride was no longer editable (just accepted / cancelled).
 */
export async function updateRidePickup(
  id: string,
  input: { pickup: string; latitude: number | null; longitude: number | null },
): Promise<Ride | null> {
  const { data, error } = await supabase
    .from('rides')
    .update({
      pickup: input.pickup,
      pickup_lat: input.latitude,
      pickup_lng: input.longitude,
    })
    .eq('id', id)
    .eq('status', 'requested')
    .select('*')
    .maybeSingle();
  if (error) throw error;
  return (data as Ride) ?? null;
}

/** Rider sets/updates the pickup note shown to the driver. Empty string clears it. */
export async function updatePickupNotes(id: string, notes: string): Promise<void> {
  const { error } = await supabase
    .from('rides')
    .update({ pickup_notes: notes.trim() || null })
    .eq('id', id);
  if (error) throw error;
}

/**
 * Mark a ride completed. When the driver's live meter has a final figure, pass
 * it as `finalFare` so the stored fare reflects what was actually metered
 * (including any traffic half-rate) — otherwise the booking estimate stands.
 */
export async function completeRide(id: string, finalFare?: number): Promise<void> {
  const patch: Record<string, unknown> = {
    status: 'completed',
    ended_at: new Date().toISOString(),
  };
  if (finalFare != null) patch.fare = finalFare;
  const { error } = await supabase.from('rides').update(patch).eq('id', id);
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

/** The rider's current active ride (request/accepted/arrived/in_progress), if any. */
// No real ride stays "active" longer than this. A 'requested' that never got a
// driver, or an 'in_progress' the driver never completed, would otherwise live
// forever and keep dragging the rider back into the ride-tracking flow on every
// app focus. So we only treat *recent* rides as resumable; older ones are stale
// and ignored (they stay in the DB as history, just not "active").
const ACTIVE_RIDE_MAX_AGE_MS = 6 * 60 * 60 * 1000; // 6 hours

export async function getMyActiveRide(): Promise<Ride | null> {
  const uid = await getUserId();
  if (!uid) throw new Error('Not signed in.');
  const cutoff = new Date(Date.now() - ACTIVE_RIDE_MAX_AGE_MS).toISOString();
  const { data, error } = await supabase
    .from('rides')
    .select('*')
    .eq('rider_id', uid)
    .in('status', ACTIVE_STATUSES)
    .gte('created_at', cutoff)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return (data as Ride) ?? null;
}

/** The driver's current active ride (accepted/arrived/in_progress), if any. */
export async function getDriverActiveRide(): Promise<Ride | null> {
  const uid = await getUserId();
  if (!uid) throw new Error('Not signed in.');
  // Ignore stale active rides the same way the rider side does: a ride the driver
  // never completed (app crash, abandoned) would otherwise count as "active"
  // forever and silently hide ALL new requests from their Requests tab.
  const cutoff = new Date(Date.now() - ACTIVE_RIDE_MAX_AGE_MS).toISOString();
  const { data, error } = await supabase
    .from('rides')
    .select('*')
    .eq('driver_id', uid)
    .in('status', ['accepted', 'arrived', 'in_progress'])
    .gte('created_at', cutoff)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return (data as Ride) ?? null;
}

/** Finished rides for the rider's Rides tab (completed + cancelled), newest first. */
export async function listMyRides(): Promise<Ride[]> {
  const uid = await getUserId();
  if (!uid) throw new Error('Not signed in.');
  const { data, error } = await supabase
    .from('rides')
    .select('*')
    .eq('rider_id', uid)
    .in('status', ['completed', 'cancelled'])
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Ride[];
}

/** Finished rides for the driver's Trip History (completed + cancelled), newest first. */
export async function listDriverRides(): Promise<Ride[]> {
  const uid = await getUserId();
  if (!uid) throw new Error('Not signed in.');
  const { data, error } = await supabase
    .from('rides')
    .select('*')
    .eq('driver_id', uid)
    .in('status', ['completed', 'cancelled'])
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Ride[];
}

/** A single ride by id (for detail / tracking screens). */
export async function getRide(id: string): Promise<Ride | null> {
  const { data, error } = await supabase.from('rides').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return (data as Ride) ?? null;
}

export type DriverStats = {
  completed: number;
  cancelled: number;
  rating: number | null; // average of rider ratings, or null if none yet
};

/** Headline driving stats for the driver's Settings screen. */
export async function getDriverStats(): Promise<DriverStats> {
  const uid = await getUserId();
  if (!uid) throw new Error('Not signed in.');

  const [completed, cancelled, ratings] = await Promise.all([
    supabase
      .from('rides')
      .select('id', { count: 'exact', head: true })
      .eq('driver_id', uid)
      .eq('status', 'completed'),
    supabase
      .from('rides')
      .select('id', { count: 'exact', head: true })
      .eq('driver_id', uid)
      .eq('status', 'cancelled'),
    supabase
      .from('reviews')
      .select('rating')
      .eq('driver_id', uid)
      .eq('kind', 'rating')
      .not('rating', 'is', null),
  ]);

  const ratingRows = ratings.data ?? [];
  const rating = ratingRows.length
    ? ratingRows.reduce((acc, r) => acc + (r.rating ?? 0), 0) / ratingRows.length
    : null;

  return {
    completed: completed.count ?? 0,
    cancelled: cancelled.count ?? 0,
    rating,
  };
}
