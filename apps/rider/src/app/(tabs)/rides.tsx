import { router, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Fragment, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FilterChips, type RideFilter } from '@/components/rides/filter-chips';
import { RideCard } from '@/components/rides/ride-card';
import { TabsHeader } from '@/components/shared/tabs-header';
import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';
import {
  RIDE_HISTORY,
  SECTION_LABELS,
  SECTION_ORDER,
  type RideSection,
  type RideWithSection,
} from '@/data/ride-history';

export default function RidesScreen() {
  const [filter, setFilter] = useState<RideFilter>('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return RIDE_HISTORY;
    if (filter === 'recent') {
      return RIDE_HISTORY.filter((r) => r.section === 'this-week' && r.status === 'completed');
    }
    return RIDE_HISTORY.filter((r) => r.status === 'cancelled');
  }, [filter]);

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
        showsVerticalScrollIndicator={false}>
        {grouped.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No rides to show.</Text>
          </View>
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
    backgroundColor: '#f0f0f0',
  },
  empty: {
    paddingTop: Spacing.xxxl,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.mutedText,
  },
});
