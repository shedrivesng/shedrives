// Rider feedback: star ratings (after a ride) and complaints (from "Get help").
// Both live in `reviews`. RLS scopes to the signed-in rider.
import { supabase } from './client';

/** Submit a 1–5 star rating for a completed ride. */
export async function createRating(input: {
  rideId?: string | null;
  driverId?: string | null;
  rating: number;
  message?: string | null;
}): Promise<void> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('Not signed in.');

  const { error } = await supabase.from('reviews').insert({
    rider_id: auth.user.id,
    driver_id: input.driverId ?? null,
    ride_id: input.rideId ?? null,
    kind: 'rating',
    rating: input.rating,
    message: input.message ?? null,
  });
  if (error) throw error;
}

/** Submit a free-text complaint about a ride. */
export async function createComplaint(input: {
  rideId?: string | null;
  driverId?: string | null;
  message: string;
}): Promise<void> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('Not signed in.');

  const { error } = await supabase.from('reviews').insert({
    rider_id: auth.user.id,
    driver_id: input.driverId ?? null,
    ride_id: input.rideId ?? null,
    kind: 'complaint',
    message: input.message,
  });
  if (error) throw error;
}

export type RiderStats = {
  totalRides: number; // completed rides
  totalReviews: number; // ratings the rider has given
};

/** Counts for the profile header. */
export async function getRiderStats(): Promise<RiderStats> {
  const [rides, reviews] = await Promise.all([
    supabase.from('rides').select('id', { count: 'exact', head: true }).eq('status', 'completed'),
    supabase.from('reviews').select('id', { count: 'exact', head: true }).eq('kind', 'rating'),
  ]);
  return {
    totalRides: rides.count ?? 0,
    totalReviews: reviews.count ?? 0,
  };
}
