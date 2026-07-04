import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@shedrives/ui/components/shared/screen-header';
import { useToast } from '@shedrives/ui/components/shared/toast';
import { EmptyState } from '@shedrives/ui/components/ui/empty-state';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { usePullRefresh } from '@shedrives/ui/lib/use-pull-refresh';

import { ConfirmRideSheet } from '@/components/rides/confirm-ride-sheet';
import { ScheduledRideCard } from '@/components/rides/scheduled-ride-card';
import { SortFilterChip } from '@/components/rides/sort-filter-chip';
import {
  claimScheduledRide,
  getMyScheduledRides,
  getScheduledRides,
  type ScheduledRide,
} from '@/data/scheduled-rides';

type Tab = 'open' | 'confirmed';
type SortKey = 'price' | 'distance';
type SortDir = 'asc' | 'desc';

// Group rides under their day bucket (preserving first-seen order), optionally
// sorting within each bucket when a sort chip is active.
function groupByDay(
  rides: ScheduledRide[],
  sortKey: SortKey | null,
  sortDir: SortDir,
): [string, ScheduledRide[]][] {
  const map = new Map<string, ScheduledRide[]>();
  for (const ride of rides) {
    const bucket = map.get(ride.dayGroup) ?? [];
    bucket.push(ride);
    map.set(ride.dayGroup, bucket);
  }
  if (sortKey) {
    const field = sortKey === 'price' ? 'price' : 'distanceKm';
    for (const bucket of map.values()) {
      bucket.sort((a, b) => (sortDir === 'asc' ? a[field] - b[field] : b[field] - a[field]));
    }
  }
  return Array.from(map.entries());
}

export default function ScheduledRidesScreen() {
  const [tab, setTab] = useState<Tab>('open');
  const [selected, setSelected] = useState<ScheduledRide | null>(null);
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  // Open = still claimable by any driver. Mine = already confirmed by me.
  const [rides, setRides] = useState<ScheduledRide[]>([]);
  const [mine, setMine] = useState<ScheduledRide[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { show } = useToast();

  const load = useCallback(async () => {
    try {
      const [open, claimed] = await Promise.all([getScheduledRides(), getMyScheduledRides()]);
      setRides(open);
      setMine(claimed);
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

  const openGroups = useMemo(() => groupByDay(rides, sortKey, sortDir), [rides, sortKey, sortDir]);
  const mineGroups = useMemo(() => groupByDay(mine, null, 'asc'), [mine]);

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
        show({ message: 'Ride confirmed - find it under Confirmed.', tone: 'success' });
        // Refresh so the ride now shows under the Confirmed tab.
        load();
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

  const groups = tab === 'open' ? openGroups : mineGroups;
  const showSort = tab === 'open' && rides.length > 0;

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <SafeAreaView edges={['top']}>
        <ScreenHeader title="Scheduled Rides" onBack={() => router.back()} />
      </SafeAreaView>

      {/* Open (claimable) vs Confirmed (rides this driver already took). */}
      <View style={styles.tabs}>
        {(['open', 'confirmed'] as const).map((t) => {
          const active = tab === t;
          const label = t === 'open' ? 'Open' : 'Confirmed';
          return (
            <Pressable
              key={t}
              onPress={() => {
                Haptics.selectionAsync();
                setTab(t);
              }}
              style={[styles.tab, active ? styles.tabActive : styles.tabInactive]}>
              <Text style={[styles.tabText, active ? styles.tabTextActive : styles.tabTextInactive]}>
                {label}
                {t === 'confirmed' && mine.length > 0 ? ` (${mine.length})` : ''}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {showSort ? (
        <View style={styles.filterRow}>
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
        </View>
      ) : null}

      {/* One growing scroll view: empty/loading states centre, a populated list
          starts at the top (keeps the list off-centre on Android). */}
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }>
        {loading ? (
          <View style={styles.centerFill}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : error ? (
          <EmptyState icon="cloud-offline-outline" title="Couldn't load rides" body={error} />
        ) : groups.length === 0 ? (
          tab === 'open' ? (
            <EmptyState
              icon="timer-outline"
              title="No open scheduled rides"
              body="Ride requests booked ahead of time will show up here."
            />
          ) : (
            <EmptyState
              icon="checkmark-circle-outline"
              title="No confirmed rides yet"
              body="Rides you confirm from the Open tab will show up here so you can plan ahead."
            />
          )
        ) : (
          groups.map(([day, dayRides]) => (
            <View key={day} style={styles.group}>
              <Text style={styles.groupTitle}>{day}</Text>
              {dayRides.map((ride) => (
                <ScheduledRideCard
                  key={ride.id}
                  ride={ride}
                  onPress={() =>
                    tab === 'open'
                      ? openRide(ride)
                      : show({
                          message: 'You confirmed this ride. The rider has your name.',
                          tone: 'info',
                        })
                  }
                />
              ))}
            </View>
          ))
        )}
      </ScrollView>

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
  tabs: {
    flexDirection: 'row',
    gap: Spacing.md,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.md,
  },
  tab: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.pill,
  },
  tabActive: {
    backgroundColor: Colors.primary,
  },
  tabInactive: {
    backgroundColor: Colors.lightGray,
  },
  tabText: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
  },
  tabTextActive: {
    color: Colors.white,
  },
  tabTextInactive: {
    color: Colors.mutedText,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.md,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
    gap: Spacing.xl,
  },
  centerFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
});
