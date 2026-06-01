import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@shedrives/ui/components/shared/screen-header';
import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';

import { ConfirmRideSheet } from '@/components/rides/confirm-ride-sheet';
import { ScheduledRideCard } from '@/components/rides/scheduled-ride-card';
import { SortFilterChip } from '@/components/rides/sort-filter-chip';
import { scheduledRides, type ScheduledRide } from '@/data/scheduled-rides';

type SortKey = 'price' | 'distance';
type SortDir = 'asc' | 'desc';

export default function ScheduledRidesScreen() {
  const [selected, setSelected] = useState<ScheduledRide | null>(null);
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>('asc');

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
    for (const ride of scheduledRides) {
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
  }, [sortKey, sortDir]);

  const openRide = (ride: ScheduledRide) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelected(ride);
  };

  const confirmRide = (ride: ScheduledRide) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setSelected(null);
    // TODO: persist accepted ride to the backend once wired up.
    console.log('Confirmed scheduled ride', ride.id);
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <SafeAreaView edges={['top']}>
        <ScreenHeader title="Scheduled Rides" onBack={() => router.back()} />
      </SafeAreaView>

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

      {scheduledRides.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="timer-outline" size={48} color={Colors.mutedText} />
          <Text style={styles.emptyTitle}>No scheduled rides</Text>
          <Text style={styles.emptyBody}>
            Ride requests booked ahead of time will show up here.
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}>
          {groups.map(([day, rides]) => (
            <View key={day} style={styles.group}>
              <Text style={styles.groupTitle}>{day}</Text>
              {rides.map((ride) => (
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
