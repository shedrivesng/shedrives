// App-wide "new ride request" chime. Mounted once in the root layout so the
// driver hears new requests on ANY screen (Home, Settings, chat…), not just the
// Requests tab. Active only while online and not on a break, and every check
// re-runs the same eligibility as the Requests list — active ride or imminent
// scheduled pickup suppresses requests, so it must suppress the chime too. It
// re-fetches via listAvailableRequests rather than trusting event payloads so
// all server-side filtering (tier matching, status) is reused exactly.
// Realtime is primary; a slow poll is a safety net in case an event is missed.
import { useEffect, useRef } from 'react';

import { getDriverActiveRide, listAvailableRequests, supabase, uniqueTopic } from '@shedrives/api';

import { getUpcomingPickup } from '@/data/scheduled-rides';
import { useDriverStatus } from './driver-status';
import { playRequestChime } from './request-sound';

const SAFETY_MS = 30000;
// Any ride change in the system fires the subscription; a short trailing
// debounce collapses bursts (e.g. a request insert + its fan-out updates)
// into one re-check.
const DEBOUNCE_MS = 400;

export function useRequestChimeWatch() {
  const { online, onBreak } = useDriverStatus();

  // Session-long memory of every request id we've already chimed for (or seen).
  // It survives online/offline toggles, so a request that merely re-appears
  // stays silent — but one that arrived WHILE offline rings once on going
  // online. null until the first fetch so the list that already exists at app
  // start stays silent.
  const seenRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!online || onBreak) return;
    let active = true;
    let checking = false;

    const check = async () => {
      if (!active || checking) return;
      checking = true;
      try {
        if (await getDriverActiveRide()) return;
        if (await getUpcomingPickup()) return;
        const ids = (await listAvailableRequests()).map((r) => r.id);
        if (!active) return;
        if (seenRef.current === null) {
          seenRef.current = new Set(ids);
          return;
        }
        const seen = seenRef.current;
        const fresh = ids.filter((id) => !seen.has(id));
        ids.forEach((id) => seen.add(id));
        if (fresh.length > 0) void playRequestChime();
      } catch {
        // transient (offline, signed out): try again on the next event/poll
      } finally {
        checking = false;
      }
    };

    check(); // baseline seed, or catch-up chime for requests that arrived while offline

    let debounce: ReturnType<typeof setTimeout> | null = null;
    const channel = supabase
      .channel(uniqueTopic('request-chime'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rides' }, () => {
        if (debounce) clearTimeout(debounce);
        debounce = setTimeout(check, DEBOUNCE_MS);
      })
      .subscribe();

    const safety = setInterval(check, SAFETY_MS);

    return () => {
      active = false;
      if (debounce) clearTimeout(debounce);
      clearInterval(safety);
      supabase.removeChannel(channel);
    };
  }, [online, onBreak]);
}
