// Ride requests the driver has Declined this session. There's no backend
// "decline" concept (a declined ride stays `requested` for other drivers), so we
// hide it locally instead. A module-level Set outlives the Trip Radar screen's
// re-fetches/polls, so a declined request stays gone until the app restarts —
// unlike component state, which the next poll would repopulate.
const dismissed = new Set<string>();

/** Hide a request from Trip Radar for the rest of this session. */
export function dismissRequest(id: string): void {
  dismissed.add(id);
}

/** Whether this request has been declined and should stay hidden. */
export function isDismissed(id: string): boolean {
  return dismissed.has(id);
}
