import { router, useFocusEffect, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { supabase, type ScheduledRideRow } from '@shedrives/api';
import { useToast } from '@shedrives/ui/components/shared/toast';
import { usePullRefresh } from '@shedrives/ui/lib/use-pull-refresh';
import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';

import { EmptyState } from '@shedrives/ui/components/ui/empty-state';
import { TabsHeader } from '@/components/shared/tabs-header';
import { ScheduledRideCard } from '@/components/schedule/scheduled-ride-card';
import { ScheduledRideDetailSheet } from '@/components/schedule/scheduled-ride-detail-sheet';
import { getScheduledRides, type ScheduledRide } from '@/data/scheduled-rides';

export default function ScheduledRidesScreen() {
  const [rides, setRides] = useState<ScheduledRide[]>([]);
  const [selected, setSelected] = useState<ScheduledRide | null>(null);
  const { show } = useToast();

  // Mirror the list in a ref so the realtime handler can read the current rides
  // without re-subscribing on every change.
  const ridesRef = useRef<ScheduledRide[]>([]);
  useEffect(() => {
    ridesRef.current = rides;
  }, [rides]);

  const load = useCallback(async () => {
    try {
      const list = await getScheduledRides();
      setRides(list);
    } catch {
      /* keep whatever we had; list just won't refresh */
    }
  }, []);

  // Pull the latest list whenever the screen regains focus, so a ride just
  // scheduled from the booking flow shows up here.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      if (active) load();
      return () => {
        active = false;
      };
    }, [load])
  );

  const { refreshing, onRefresh } = usePullRefresh(load);

  // Live banner: when a driver claims one of these bookings, driver_name fills
  // in on the rider's row. Realtime enforces RLS, so we only ever hear about our
  // own rides. We alert once — the first time a previously-open ride gets a name.
  useEffect(() => {
    const channel = supabase
      .channel('my-scheduled-rides')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'scheduled_rides' },
        (payload) => {
          const row = payload.new as ScheduledRideRow;
          const existing = ridesRef.current.find((r) => r.id === row.id);
          if (!row.driver_name || !existing || existing.driverName) return;
          show({ message: `${row.driver_name} will be your driver.`, tone: 'success' });
          setRides((prev) =>
            prev.map((r) => (r.id === row.id ? { ...r, driverName: row.driver_name! } : r))
          );
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [show]);

  const groups = useMemo(() => {
    const map = new Map<string, ScheduledRide[]>();
    for (const ride of rides) {
      const bucket = map.get(ride.dayGroup) ?? [];
      bucket.push(ride);
      map.set(ride.dayGroup, bucket);
    }
    return Array.from(map.entries());
  }, [rides]);

  const deschedule = useCallback((ride: ScheduledRide) => {
    setSelected(null);
    router.push({
      pathname: '/deschedule-ride',
      params: { id: ride.id, price: String(ride.price) },
    } as Href);
  }, []);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <SafeAreaView edges={['top']}>
        <TabsHeader
          title="Scheduled rides"
          showBack
          showSos={false}
          onBack={() => router.back()}
        />
      </SafeAreaView>

      {rides.length === 0 ? (
        <EmptyState
          icon="calendar-outline"
          title="No scheduled rides"
          body="Rides you book ahead of time will appear here."
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
          }>
          {groups.map(([day, dayRides]) => (
            <View key={day} style={styles.group}>
              <Text style={styles.groupTitle}>{day}</Text>
              {dayRides.map((ride) => (
                <ScheduledRideCard
                  key={ride.id}
                  ride={ride}
                  onPress={() => setSelected(ride)}
                />
              ))}
            </View>
          ))}
        </ScrollView>
      )}

      <ScheduledRideDetailSheet
        ride={selected}
        onClose={() => setSelected(null)}
        onDeschedule={deschedule}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  list: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxl,
    gap: Spacing.xl,
  },
  group: {
    gap: Spacing.md,
  },
  groupTitle: {
    fontFamily: Fonts.bold,
    fontSize: 13,
    color: Colors.mutedText,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    gap: Spacing.sm,
  },
  emptyTitle: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.black,
    marginTop: Spacing.md,
  },
  emptyBody: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.mutedText,
    textAlign: 'center',
  },
});
