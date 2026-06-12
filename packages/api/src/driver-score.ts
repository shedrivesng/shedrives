// The driver's performance score, derived from real ride outcomes and rider
// ratings. SheDrives doesn't track how many requests were *offered* to a driver,
// so there's no honest "acceptance rate" — instead the score is built from the
// signals we actually have: how reliably they finish accepted rides, how riders
// rate them, and how much driving experience they've built up. A brand-new
// driver (no finished rides, no ratings) scores 0 across the board.
import { supabase } from './client';

export type ScoreFactor = {
  id: string;
  label: string;
  // 0–100, how well the driver is doing on this factor.
  percent: number;
  // Short hint shown under the bar.
  hint: string;
};

export type DriverScore = {
  value: number; // 0–100 overall
  status: 'good' | 'warning';
  statusLabel: string;
  summary: string;
  factors: ScoreFactor[];
  tips: string[];
};

// Completed trips that earn a full "experience" score. Below this the factor
// scales up linearly, so new drivers start low and climb as they drive.
const EXPERIENCE_TARGET = 50;

const SUMMARY =
  'Your driver score reflects how reliably you complete rides and how riders rate you. A higher score unlocks rewards and priority on new requests.';

const TIPS = [
  'Finish the rides you accept.',
  'Avoid cancelling after accepting.',
  'Only go online when you can complete trips.',
  'Keep your vehicle clean and arrive on time for top ratings.',
];

const clampPct = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

/** The signed-in driver's overall score + factor breakdown. */
export async function getDriverScore(): Promise<DriverScore> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('Not signed in.');
  const uid = auth.user.id;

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

  const completedCount = completed.count ?? 0;
  const cancelledCount = cancelled.count ?? 0;
  const finished = completedCount + cancelledCount;

  const ratingRows = ratings.data ?? [];
  const avgRating = ratingRows.length
    ? ratingRows.reduce((acc, r) => acc + (r.rating ?? 0), 0) / ratingRows.length
    : null;

  // Each factor stays at 0 until there's data behind it.
  const completionPct = finished ? clampPct((completedCount / finished) * 100) : 0;
  const ratingPct = avgRating != null ? clampPct((avgRating / 5) * 100) : 0;
  const experiencePct = clampPct((completedCount / EXPERIENCE_TARGET) * 100);

  const factors: ScoreFactor[] = [
    {
      id: 'completion',
      label: 'Completion rate',
      percent: completionPct,
      hint: finished
        ? `You completed ${completedCount} of ${finished} accepted rides`
        : 'Complete the rides you accept to build this up',
    },
    {
      id: 'rating',
      label: 'Rider ratings',
      percent: ratingPct,
      hint:
        avgRating != null
          ? `Your average rating is ${avgRating.toFixed(1)} out of 5`
          : 'Ratings appear after riders review your trips',
    },
    {
      id: 'experience',
      label: 'Experience',
      percent: experiencePct,
      hint: `${completedCount} completed ${completedCount === 1 ? 'trip' : 'trips'} so far`,
    },
  ];

  // Weighted blend of the three factors → overall score.
  const value = clampPct(completionPct * 0.4 + ratingPct * 0.4 + experiencePct * 0.2);

  const status: DriverScore['status'] = value >= 70 ? 'good' : 'warning';
  const statusLabel = value === 0 ? 'Getting started' : value >= 70 ? 'Good standing' : 'Needs improvement';

  return { value, status, statusLabel, summary: SUMMARY, factors, tips: TIPS };
}
