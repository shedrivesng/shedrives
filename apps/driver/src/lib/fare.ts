// Fare meter helpers for the driver's active-ride screen.
//
// The fare is no longer a simple rate × time: in slow traffic (below 15 km/h)
// the minute rate is halved, so the running total depends on the speed history
// and must be ACCUMULATED tick by tick (see active-ride.tsx). The rate maths
// itself lives in @shedrives/api `pricing`; this module only carries the small
// UI/utility helpers the meter needs.

// Average of the recent speed samples, smoothing out GPS jitter so the fare
// doesn't flicker across the 15 km/h traffic threshold. Ignores null samples;
// returns null when the window holds no usable reading.
export function smoothSpeed(samples: (number | null)[]): number | null {
  const valid = samples.filter((s): s is number => s != null);
  if (valid.length === 0) return null;
  return valid.reduce((acc, s) => acc + s, 0) / valid.length;
}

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
