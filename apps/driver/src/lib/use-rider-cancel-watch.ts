import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';

import { getRide, supabase, uniqueTopic, type Ride } from '@shedrives/api';

// Watch a ride for a rider-initiated cancellation while the driver is mid-flow
// (coordinating in chat, or running the trip on the live screen). Without this
// the driver screens fetch the ride once and never learn it was cancelled, so
// the driver would sit on a dead ride. Realtime is primary; a slow poll is a
// safety net in case an event is missed.
//
// The callback only fires while the calling screen is FOCUSED. The driver flow
// keeps chat mounted under active-ride, so without this guard BOTH screens would
// react to the same cancel and double-navigate; focus-gating means only the
// screen the driver is actually looking at responds (same principle as the
// rider's ride screens).
const SAFETY_MS = 20000;

export function useRiderCancelWatch(rideId: string | undefined, onCancelled: () => void) {
  const focused = useRef(true);
  const fired = useRef(false);
  const cb = useRef(onCancelled);
  cb.current = onCancelled;

  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      return () => {
        focused.current = false;
      };
    }, []),
  );

  useEffect(() => {
    if (!rideId) return;
    let active = true;

    const check = (r: Ride | null) => {
      if (!active || !r) return;
      if (r.status === 'cancelled' && focused.current && !fired.current) {
        fired.current = true;
        cb.current();
      }
    };

    // Catch a cancellation that already happened before this screen mounted
    // (e.g. the driver re-opened the ride), then watch for live changes.
    getRide(rideId).then(check).catch(() => {});

    // Unique topic per subscription: chat stays mounted under active-ride and
    // both run this hook, so a shared `driver-ride-<id>` topic would collide
    // ("cannot add callbacks after subscribe()"). See uniqueTopic.
    const channel = supabase
      .channel(uniqueTopic(`driver-ride-${rideId}`))
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'rides', filter: `id=eq.${rideId}` },
        (payload) => check(payload.new as Ride),
      )
      .subscribe();

    const safety = setInterval(() => {
      getRide(rideId).then(check).catch(() => {});
    }, SAFETY_MS);

    return () => {
      active = false;
      clearInterval(safety);
      supabase.removeChannel(channel);
    };
  }, [rideId]);
}
