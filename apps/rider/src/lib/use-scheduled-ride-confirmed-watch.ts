import { router, type Href } from 'expo-router';
import { useEffect, useRef } from 'react';

import { supabase, uniqueTopic, type ScheduledRideRow } from '@shedrives/api';
import { useToast } from '@shedrives/ui/components/shared/toast';

import { getScheduledRides } from '@/data/scheduled-rides';

// Watches the rider's scheduled rides app-wide. The moment a driver confirms one
// (driver_id fills in), we show a *tappable* toast that routes to the Scheduled
// Rides page — clearer than a passing "so-and-so will be your driver" message
// the rider might not connect to anything, especially if they'd forgotten the
// booking. Mounted at the tabs layout so it fires wherever the rider is.
//
// RLS scopes realtime to the rider's own rows, so we only ever hear about our
// own scheduled rides. We alert once per ride: the first time a previously-open
// booking gains a driver.
export function useScheduledRideConfirmedWatch() {
  const { show } = useToast();
  // Ride ids we've already treated as confirmed, so a reconnect or a refresh
  // never re-alerts for a confirmation the rider has already seen.
  const confirmedIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    let active = true;

    // Seed with rides already confirmed before this mounted — those aren't new,
    // so we shouldn't toast for them.
    getScheduledRides()
      .then((rides) => {
        if (!active) return;
        for (const r of rides) if (r.driverName) confirmedIds.current.add(r.id);
      })
      .catch(() => {});

    const channel = supabase
      .channel(uniqueTopic('rider-scheduled-confirmed'))
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'scheduled_rides' },
        (payload) => {
          const row = payload.new as ScheduledRideRow;
          if (!row.driver_id || !row.driver_name) return;
          if (confirmedIds.current.has(row.id)) return;
          confirmedIds.current.add(row.id);
          show({
            message: `${row.driver_name} confirmed your scheduled ride. Tap to view.`,
            tone: 'success',
            duration: 6000,
            onPress: () => router.push('/profile/scheduled-rides' as Href),
          });
        },
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [show]);
}
