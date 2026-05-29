import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';

import { StatCard } from '@/components/profile/stat-card';
import { FilterTabs } from '@/components/rides/filter-tabs';
import { RidesSkeleton } from '@/components/rides/rides-skeleton';
import { TripCard } from '@/components/rides/trip-card';
import { DriverHeader } from '@/components/shared/driver-header';
import { Entrance } from '@/components/shared/entrance';
import { recentTrips, tripStats, type RideFilter } from '@/data/rides';

export default function RidesTab() {
  const [filter, setFilter] = useState<RideFilter>('today');

  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 900);
    return () => clearTimeout(t);
  }, []);

  const handleSos = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    // TODO: trigger SOS
  }, []);
  const handleFilterChange = useCallback((next: RideFilter) => {
    Haptics.selectionAsync();
    setFilter(next);
  }, []);
  const handleDetails = useCallback((id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({ pathname: '/rides/[id]', params: { id } });
  }, []);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <SafeAreaView edges={['top']}>
        <DriverHeader title="Ride History" onSos={handleSos} />
      </SafeAreaView>

      {loading ? (
        <RidesSkeleton />
      ) : (
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        <Entrance delay={0}>
          <FilterTabs value={filter} onChange={handleFilterChange} />
        </Entrance>

        <Entrance delay={80} style={styles.statsRow}>
          <StatCard label="Total Trips" value={tripStats.totalTrips} />
          <StatCard label="Hours Active" value={tripStats.hoursActive} />
        </Entrance>

        <Entrance delay={160}>
          <Text style={styles.sectionTitle}>Recent Trips</Text>
        </Entrance>

        <View style={styles.tripList}>
          {recentTrips.map((trip, index) => (
            <Entrance key={trip.id} delay={240 + index * 80}>
              <TripCard trip={trip} onDetails={() => handleDetails(trip.id)} />
            </Entrance>
          ))}
        </View>
      </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  scroll: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
    gap: Spacing.lg,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  sectionTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 20,
    color: Colors.black,
    marginTop: Spacing.xl,
  },
  tripList: {
    gap: Spacing.xl,
  },
});
