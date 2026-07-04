// Driver earnings, derived from completed rides. SheDrives holds no money —
// riders pay drivers directly — so "earnings" is simply the sum of fares on the
// driver's completed rides over a time window. The breakdown is by ride type
// (the only real dimension we have; there are no tips/bonuses in the data).
import { supabase } from './client';

export type EarningsRange =
  | 'today'
  | 'thisWeek'
  | 'lastWeek'
  | 'thisMonth'
  | 'last3Months'
  | 'last6Months';

export type EarningsBreakdown = { label: string; value: number };

export type DriverEarnings = {
  total: number;
  completedRides: number;
  byType: EarningsBreakdown[]; // earnings grouped by ride type, largest first
};

/** [start, end) date bounds for an earnings range, computed in local time. */
function rangeBounds(range: EarningsRange): { start: Date; end: Date } {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  // Monday-based weekday index (Mon=0 … Sun=6).
  const weekday = (startOfDay.getDay() + 6) % 7;
  const thisMonday = new Date(startOfDay);
  thisMonday.setDate(startOfDay.getDate() - weekday);

  switch (range) {
    case 'today':
      return { start: startOfDay, end: now };
    case 'thisWeek':
      return { start: thisMonday, end: now };
    case 'lastWeek': {
      const start = new Date(thisMonday);
      start.setDate(thisMonday.getDate() - 7);
      return { start, end: thisMonday };
    }
    case 'thisMonth':
      return { start: new Date(now.getFullYear(), now.getMonth(), 1), end: now };
    case 'last3Months':
      return { start: new Date(now.getFullYear(), now.getMonth() - 3, now.getDate()), end: now };
    case 'last6Months':
      return { start: new Date(now.getFullYear(), now.getMonth() - 6, now.getDate()), end: now };
  }
}

/** The signed-in driver's earnings over the given range. */
export async function getDriverEarnings(range: EarningsRange): Promise<DriverEarnings> {
  // getSession() reads the cached session locally; getUser() would add a network
  // round-trip to the auth server before the earnings query even starts, which
  // is a noticeable chunk of the "chart loads slow" delay on mobile data.
  const { data: auth } = await supabase.auth.getSession();
  const userId = auth.session?.user.id;
  if (!userId) throw new Error('Not signed in.');
  const { start, end } = rangeBounds(range);

  const { data, error } = await supabase
    .from('rides')
    .select('fare, ride_type')
    .eq('driver_id', userId)
    .eq('status', 'completed')
    .gte('created_at', start.toISOString())
    .lt('created_at', end.toISOString());
  if (error) throw error;

  const rows = data ?? [];
  const total = rows.reduce((sum, r) => sum + (r.fare ?? 0), 0);

  const byTypeMap = new Map<string, number>();
  for (const r of rows) {
    const key = r.ride_type ?? 'Standard';
    byTypeMap.set(key, (byTypeMap.get(key) ?? 0) + (r.fare ?? 0));
  }
  const byType = [...byTypeMap.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);

  return { total, completedRides: rows.length, byType };
}
