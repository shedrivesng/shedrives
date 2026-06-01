import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

import { AcceptRideModal } from '@/components/home/accept-ride-modal';
import { DeclineRideModal } from '@/components/home/decline-ride-modal';
import { RideRequestCard } from '@/components/home/ride-request-card';
import { StatCard } from '@/components/profile/stat-card';
import { FilterTabs } from '@/components/rides/filter-tabs';
import { RidesSkeleton } from '@/components/rides/rides-skeleton';
import { TripCard } from '@/components/rides/trip-card';
import { DriverHeader } from '@/components/shared/driver-header';
import { Entrance } from '@/components/shared/entrance';
import { rideRequests, type RideRequest } from '@/data/home';
import { recentTrips, tripStats, type RideFilter } from '@/data/rides';

export default function RidesTab() {
  const [filter, setFilter] = useState<RideFilter>('today');
  const [loading, setLoading] = useState(true);

  const [selectedRequest, setSelectedRequest] = useState<RideRequest | null>(null);
  const [showAcceptModal, setShowAcceptModal] = useState(false);
  const [showDeclineModal, setShowDeclineModal] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 900);
    return () => clearTimeout(t);
  }, []);

  const handleSos = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  }, []);
  const handleFilterChange = useCallback((next: RideFilter) => {
    Haptics.selectionAsync();
    setFilter(next);
  }, []);
  const handleDetails = useCallback((id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({ pathname: '/rides/[id]', params: { id } });
  }, []);

  const handleAccept = useCallback((request: RideRequest) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedRequest(request);
    setShowAcceptModal(true);
  }, []);

  const handleDecline = useCallback((request: RideRequest) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedRequest(request);
    setShowDeclineModal(true);
  }, []);

  const confirmAccept = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setShowAcceptModal(false);
    setSelectedRequest(null);
  }, []);

  const confirmDecline = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setShowDeclineModal(false);
    setSelectedRequest(null);
  }, []);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <SafeAreaView edges={['top']}>
        <DriverHeader title="Rides" onSos={handleSos} />
      </SafeAreaView>

      {loading ? (
        <RidesSkeleton />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}>
          <Entrance delay={0} style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>Ride Requests</Text>
            <View style={styles.pill}>
              <Text style={styles.pillText}>{rideRequests.length} Active</Text>
            </View>
          </Entrance>

          {rideRequests.length === 0 ? (
            <Entrance delay={80}>
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>No active requests</Text>
                <Text style={styles.emptyText}>
                  Go online from the Home tab to start receiving ride requests.
                </Text>
              </View>
            </Entrance>
          ) : (
            rideRequests.map((request, index) => (
              <Entrance key={request.id} delay={80 + index * 60}>
                <RideRequestCard
                  name={request.name}
                  rating={request.rating}
                  price={request.price}
                  distanceMiles={request.distanceMiles}
                  etaMin={request.etaMin}
                  onAccept={() => handleAccept(request)}
                  onDecline={() => handleDecline(request)}
                />
              </Entrance>
            ))
          )}

          <Entrance delay={200}>
            <FilterTabs value={filter} onChange={handleFilterChange} />
          </Entrance>

          <Entrance delay={260} style={styles.statsRow}>
            <StatCard label="Total Trips" value={tripStats.totalTrips} />
            <StatCard label="Hours Active" value={tripStats.hoursActive} />
          </Entrance>

          <Entrance delay={320}>
            <Text style={styles.sectionTitle}>Recent Trips</Text>
          </Entrance>

          <View style={styles.tripList}>
            {recentTrips.map((trip, index) => (
              <Entrance key={trip.id} delay={400 + index * 80}>
                <TripCard trip={trip} onDetails={() => handleDetails(trip.id)} />
              </Entrance>
            ))}
          </View>
        </ScrollView>
      )}

      <AcceptRideModal
        visible={showAcceptModal}
        request={selectedRequest}
        onClose={() => setShowAcceptModal(false)}
        onConfirm={confirmAccept}
      />

      <DeclineRideModal
        visible={showDeclineModal}
        onClose={() => setShowDeclineModal(false)}
        onConfirmDecline={confirmDecline}
      />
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
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 20,
    color: Colors.black,
    marginTop: Spacing.lg,
  },
  pill: {
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    marginTop: Spacing.lg,
  },
  pillText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    color: Colors.primary,
  },
  emptyCard: {
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    backgroundColor: Colors.lightGray,
    gap: Spacing.xs,
  },
  emptyTitle: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  emptyText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
    lineHeight: 18,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  tripList: {
    gap: Spacing.xl,
  },
});
