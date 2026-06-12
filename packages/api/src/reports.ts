// Drivers reporting riders. Reports land in `rider_reports` for the future
// super-admin to review. RLS scopes inserts/reads to the reporting driver.
import { supabase } from './client';

/** File a report against a rider after a ride. */
export async function reportRider(input: {
  rideId?: string | null;
  riderId?: string | null;
  riderName?: string | null;
  reason: string;
  details?: string | null;
}): Promise<void> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('Not signed in.');

  const { error } = await supabase.from('rider_reports').insert({
    driver_id: auth.user.id,
    rider_id: input.riderId ?? null,
    ride_id: input.rideId ?? null,
    rider_name: input.riderName ?? null,
    reason: input.reason,
    details: input.details?.trim() || null,
  });
  if (error) throw error;
}
