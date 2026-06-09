import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';

import { TabsHeader } from '@/components/shared/tabs-header';
import { ScheduledRideCard } from '@/components/schedule/scheduled-ride-card';
import { ScheduledRideDetailSheet } from '@/components/schedule/scheduled-ride-detail-sheet';
import { getScheduledRides, type ScheduledRide } from '@/data/scheduled-rides';

export default function ScheduledRidesScreen() {
  const [rides, setRides] = useState<ScheduledRide[]>([]);
  const [selected, setSelected] = useState<ScheduledRide | null>(null);

  // Pull the latest list whenever the screen regains focus, so a ride just
  // scheduled from the booking flow shows up here.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      getScheduledRides()
        .then((list) => {
          if (active) setRides(list);
        })
        .catch(() => {
          /* keep whatever we had; list just won't refresh */
        });
      return () => {
        active = false;
      };
    }, [])
  );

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
        <View style={styles.empty}>
          <Ionicons name="calendar-outline" size={48} color={Colors.mutedText} />
          <Text style={styles.emptyTitle}>No scheduled rides</Text>
          <Text style={styles.emptyBody}>
            Rides you book ahead of time will appear here.
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}>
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
