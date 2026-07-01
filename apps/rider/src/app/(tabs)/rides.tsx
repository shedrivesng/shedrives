import { router, useFocusEffect, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Fragment, useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { listMyRides, type Ride as DbRide } from '@shedrives/api';
import { EmptyState } from '@shedrives/ui/components/ui/empty-state';
import { usePullRefresh } from '@shedrives/ui/lib/use-pull-refresh';
import { FilterChips, type RideFilter } from '@/components/rides/filter-chips';
import { RideCard, type Ride } from '@/components/rides/ride-card';
import { TabsHeader } from '@/components/shared/tabs-header';
import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';
import {
  SECTION_LABELS,
  SECTION_ORDER,
  type RideSection,
  type RideWithSection,
} from '@/data/ride-history';

// Which list bucket a trip falls into, by age.
function sectionFor(createdAt: Date): RideSection {
  const now = new Date();
  const days = (now.getTime() - createdAt.getTime()) / 86_400_000;
  if (days <= 7) return 'this-week';
  if (createdAt.getMonth() === now.getMonth() && createdAt.getFullYear() === now.getFullYear()) {
    return 'earlier-this-month';
  }
  return 'older';
}

function formatDateLabel(iso: string): string {
  return new Date(iso).toLocaleString('en-NG', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Map a DB ride row to the RideCard view model + its section bucket.
function toRideWithSection(r: DbRide): RideWithSection {
  const ride: Ride = {
    id: r.id,
    status: r.status === 'cancelled' ? 'cancelled' : 'completed',
    driverName: r.driver_name ?? undefined,
    driverInitial: (r.driver_name ?? '').charAt(0).toUpperCase() || undefined,
    driverVerified: r.driver_name ? true : undefined,
    carModel: r.car_model ?? undefined,
    priceNgn: r.status === 'cancelled' ? 0 : r.fare,
    dateLabel: formatDateLabel(r.created_at),
    pickup: r.pickup ?? '-',
    destination: r.dropoff ?? '-',
  };
  return { ...ride, section: sectionFor(new Date(r.created_at)) };
}

export default function RidesScreen() {
  const [filter, setFilter] = useState<RideFilter>('all');
  const [rides, setRides] = useState<RideWithSection[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const rows = await listMyRides();
      setRides(rows.map(toRideWithSection));
    } catch {
      // keep whatever's already shown
    }
  }, []);

  // Reload on focus so a ride just completed/cancelled shows up.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      load().finally(() => {
        if (active) setLoading(false);
      });
      return () => {
        active = false;
      };
    }, [load]),
  );

  const { refreshing, onRefresh } = usePullRefresh(load);

  const filtered = useMemo(() => {
    if (filter === 'all') return rides;
    if (filter === 'recent') {
      return rides.filter((r) => r.section === 'this-week' && r.status === 'completed');
    }
    return rides.filter((r) => r.status === 'cancelled');
  }, [filter, rides]);

  const grouped = useMemo(() => {
    const map = new Map<RideSection, RideWithSection[]>();
    for (const ride of filtered) {
      const list = map.get(ride.section) ?? [];
      list.push(ride);
      map.set(ride.section, list);
    }
    return SECTION_ORDER.map((section) => ({
      section,
      rides: map.get(section) ?? [],
    })).filter((g) => g.rides.length > 0);
  }, [filtered]);

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <StatusBar style="dark" />
      <TabsHeader title="Rides" />

      <View style={styles.filtersWrap}>
        <FilterChips value={filter} onChange={setFilter} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }>
        {loading ? (
          <View style={styles.empty}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : grouped.length === 0 ? (
          <EmptyState
            icon="car-outline"
            title="No rides yet"
            body={
              filter === 'cancelled'
                ? "You haven't cancelled any rides."
                : 'Your completed and cancelled rides will appear here.'
            }
          />
        ) : (
          grouped.map(({ section, rides }) => (
            <View key={section} style={styles.section}>
              <Text style={styles.sectionLabel}>{SECTION_LABELS[section]}</Text>
              <View style={styles.cards}>
                {rides.map((ride, i) => (
                  <Fragment key={ride.id}>
                    <RideCard
                      ride={ride}
                      onPress={() => router.push(`/rides/${ride.id}` as Href)}
                    />
                    {i < rides.length - 1 ? <View style={styles.divider} /> : null}
                  </Fragment>
                ))}
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  filtersWrap: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.md,
  },
  scroll: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
    // Lets the empty state (flex:1) fill and centre, while a populated list
    // still starts at the top.
    flexGrow: 1,
  },
  section: {
    gap: Spacing.xs,
    marginBottom: Spacing.xl,
  },
  sectionLabel: {
    fontFamily: Fonts.extraBold,
    fontSize: 18,
    color: Colors.black,
  },
  cards: {
    gap: 0,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.cardBorder,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
