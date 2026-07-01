import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@shedrives/ui/components/shared/screen-header';
import { useToast } from '@shedrives/ui/components/shared/toast';
import { EmptyState } from '@shedrives/ui/components/ui/empty-state';
import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';
import { usePullRefresh } from '@shedrives/ui/lib/use-pull-refresh';

import { ConfirmRideSheet } from '@/components/rides/confirm-ride-sheet';
import { ScheduledRideCard } from '@/components/rides/scheduled-ride-card';
import { SortFilterChip } from '@/components/rides/sort-filter-chip';
import { claimScheduledRide, getScheduledRides, type ScheduledRide } from '@/data/scheduled-rides';

type SortKey = 'price' | 'distance';
type SortDir = 'asc' | 'desc';

export default function ScheduledRidesScreen() {
  const [selected, setSelected] = useState<ScheduledRide | null>(null);
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [rides, setRides] = useState<ScheduledRide[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { show } = useToast();

  const load = useCallback(async () => {
    try {
      const data = await getScheduledRides();
      setRides(data);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load scheduled rides.');
    }
  }, []);

  useEffect(() => {
    let active = true;
    load().finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [load]);

  const { refreshing, onRefresh } = usePullRefresh(load);

  // Tap an inactive chip to sort ascending; tap the active one to flip direction.
  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  // Group rides under their day bucket, preserving first-seen order, then sort
  // within each group when a filter is active.
  const groups = useMemo(() => {
    const map = new Map<string, ScheduledRide[]>();
    for (const ride of rides) {
      const bucket = map.get(ride.dayGroup) ?? [];
      bucket.push(ride);
      map.set(ride.dayGroup, bucket);
    }
    if (sortKey) {
      const field = sortKey === 'price' ? 'price' : 'distanceKm';
      for (const bucket of map.values()) {
        bucket.sort((a, b) =>
          sortDir === 'asc' ? a[field] - b[field] : b[field] - a[field]
        );
      }
    }
    return Array.from(map.entries());
  }, [rides, sortKey, sortDir]);

  const openRide = (ride: ScheduledRide) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelected(ride);
  };

  const confirmRide = async (ride: ScheduledRide) => {
    setSelected(null);
    // Optimistically drop it from the open queue; restore if the claim fails.
    setRides((prev) => prev.filter((r) => r.id !== ride.id));
    try {
      const claimed = await claimScheduledRide(ride.id);
      if (claimed) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        show({ message: 'Ride confirmed - the rider will see your name.', tone: 'success' });
      } else {
        // Lost the race: another driver took it just before us.
        setRides((prev) => (prev.some((r) => r.id === ride.id) ? prev : [...prev, ride]));
        show({ message: 'Another driver just took this ride.', tone: 'info' });
      }
    } catch {
      setRides((prev) => (prev.some((r) => r.id === ride.id) ? prev : [...prev, ride]));
      show({ message: 'Could not confirm the ride. Please try again.', tone: 'error' });
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <SafeAreaView edges={['top']}>
        <ScreenHeader title="Scheduled Rides" onBack={() => router.back()} />
      </SafeAreaView>

      {rides.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}>
          <SortFilterChip
            label="Price"
            active={sortKey === 'price'}
            direction={sortDir}
            onPress={() => toggleSort('price')}
          />
          <SortFilterChip
            label="Distance"
            active={sortKey === 'distance'}
            direction={sortDir}
            onPress={() => toggleSort('distance')}
          />
        </ScrollView>
      ) : null}

      {loading ? (
        <View style={styles.empty}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : error ? (
        <EmptyState icon="cloud-offline-outline" title="Couldn't load rides" body={error} />
      ) : rides.length === 0 ? (
        <EmptyState
          icon="timer-outline"
          title="No scheduled rides"
          body="Ride requests booked ahead of time will show up here."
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
                  onPress={() => openRide(ride)}
                />
              ))}
            </View>
          ))}
        </ScrollView>
      )}

      <ConfirmRideSheet
        ride={selected}
        onClose={() => setSelected(null)}
        onConfirm={confirmRide}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
    // height: "auto",
  },
  filterRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.md,
    marginVertical: Spacing.xl,
    // justifyContent: 'flex-end',
  },
  list: {
    paddingHorizontal: Spacing.xl,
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
});
