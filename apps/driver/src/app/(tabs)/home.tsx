import { StatusBar } from 'expo-status-bar';
import { useCallback } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

import { DriverHeader } from '@/components/shared/driver-header';
import { EarningsCard } from '@/components/home/earnings-card';
import { LocationCard } from '@/components/home/location-card';
import { RideRequestCard } from '@/components/home/ride-request-card';
import { driverLocation, rideRequests, todayStats } from '@/data/home';

export default function DriverHomeTab() {
  const handleAccept = useCallback((_id: string) => {
    // TODO: accept ride request
  }, []);
  const handleDecline = useCallback((_id: string) => {
    // TODO: decline ride request
  }, []);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <SafeAreaView edges={['top']}>
        <DriverHeader onSos={() => { /* TODO: trigger SOS */ }} />
      </SafeAreaView>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        <LocationCard location={driverLocation} />

        <EarningsCard
          earnings={todayStats.earnings}
          totalRides={todayStats.totalRides}
          activeTime={todayStats.activeTime}
        />

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Nearby Ride Requests</Text>
          <View style={styles.pill}>
            <Text style={styles.pillText}>{rideRequests.length} Active</Text>
          </View>
        </View>

        {rideRequests.map((request) => (
          <RideRequestCard
            key={request.id}
            name={request.name}
            rating={request.rating}
            price={request.price}
            distanceMiles={request.distanceMiles}
            etaMin={request.etaMin}
            onAccept={() => handleAccept(request.id)}
            onDecline={() => handleDecline(request.id)}
          />
        ))}
      </ScrollView>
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
    paddingBottom: Spacing.xl,
    gap: Spacing.lg,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.lg,
  },
  sectionTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 20,
    color: Colors.black,
    marginTop: Spacing.xl,
  },
  pill: {
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
  },
  pillText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    color: Colors.primary,
  },
});
