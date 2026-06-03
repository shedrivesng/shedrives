// Ride fare accrues at a flat per-minute rate while the ride is active.
export const FARE_PER_MIN = 350;

export const fareForSeconds = (seconds: number) =>
  Math.round((seconds / 60) * FARE_PER_MIN);

// mm:ss clock for the elapsed timer.
export const formatClock = (totalSeconds: number) => {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
};

// Human-readable duration for the summary, e.g. "3 min 20 sec".
export const formatDuration = (totalSeconds: number) => {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  if (m === 0) return `${s} sec`;
  return `${m} min ${s} sec`;
};
