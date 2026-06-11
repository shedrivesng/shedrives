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

export type DriverRatingReview = {
  id: string;
  rating: number;
  message: string | null;
  created_at: string;
};

export type DriverRatingSummary = {
  average: number;
  totalRatings: number;
  // Counts per star, 5 down to 1, for the distribution bars.
  distribution: { stars: number; count: number }[];
  reviews: DriverRatingReview[]; // most recent first
};

/**
 * The signed-in driver's rating summary: average, per-star distribution, and
 * recent rating feedback. Empty (zeros) until riders have rated them. Rider
 * identities aren't exposed here — the screen shows ratings anonymously.
 */
export async function getDriverRatingSummary(): Promise<DriverRatingSummary> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('Not signed in.');

  const { data, error } = await supabase
    .from('reviews')
    .select('id, rating, message, created_at')
    .eq('driver_id', auth.user.id)
    .eq('kind', 'rating')
    .not('rating', 'is', null)
    .order('created_at', { ascending: false });
  if (error) throw error;

  const rows = data ?? [];
  const totalRatings = rows.length;
  const sum = rows.reduce((acc, r) => acc + (r.rating ?? 0), 0);
  const average = totalRatings ? sum / totalRatings : 0;

  const counts = new Map<number, number>([
    [5, 0],
    [4, 0],
    [3, 0],
    [2, 0],
    [1, 0],
  ]);
  for (const r of rows) {
    if (r.rating != null) counts.set(r.rating, (counts.get(r.rating) ?? 0) + 1);
  }
  const distribution = [5, 4, 3, 2, 1].map((stars) => ({ stars, count: counts.get(stars) ?? 0 }));

  return {
    average,
    totalRatings,
    distribution,
    reviews: rows.slice(0, 20).map((r) => ({
      id: r.id,
      rating: r.rating as number,
      message: r.message,
      created_at: r.created_at,
    })),
  };
}
