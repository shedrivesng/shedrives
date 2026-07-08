// Human-readable duration from whole minutes, growing units as needed:
// "5 mins", "1 hr 30 mins", "2 hrs", "1 day 4 hrs", "2 wks 1 day".
//
// At most the two LARGEST adjacent units are shown — "1 hr 30 mins" reads
// well, "1 day 3 hrs 12 mins" is noise for an estimate. A zero second unit
// is dropped ("2 hrs", never "2 hrs 0 mins").
const UNITS = [
  { name: 'wk', mins: 7 * 24 * 60 },
  { name: 'day', mins: 24 * 60 },
  { name: 'hr', mins: 60 },
  { name: 'min', mins: 1 },
] as const;

export function formatDuration(totalMinutes: number): string {
  const total = Math.max(0, Math.round(totalMinutes));
  if (total < 1) return 'less than a min';
  const parts: string[] = [];
  let rest = total;
  for (const unit of UNITS) {
    const n = Math.floor(rest / unit.mins);
    if (n === 0) {
      // Nothing at this size: stop if we already have the lead unit (keeps
      // the two parts adjacent — "1 day", not "1 day 5 mins"), else keep
      // looking for the first non-zero unit.
      if (parts.length > 0) break;
      continue;
    }
    parts.push(`${n} ${unit.name}${n > 1 ? 's' : ''}`);
    if (parts.length === 2) break;
    rest -= n * unit.mins;
  }
  return parts.join(' ');
}
