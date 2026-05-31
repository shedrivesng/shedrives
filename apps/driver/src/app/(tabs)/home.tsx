import * as Haptics from 'expo-haptics';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

import { DriverHeader } from '@/components/shared/driver-header';
import { Entrance } from '@/components/shared/entrance';
import { EarningsCard } from '@/components/home/earnings-card';
import { HomeSkeleton } from '@/components/home/home-skeleton';
import { LocationCard } from '@/components/home/location-card';
import { RideRequestCard } from '@/components/home/ride-request-card';
import { driverLocation, rideRequests, todayStats, RideRequest } from '@/data/home';
import { AcceptRideModal } from '@/components/home/accept-ride-modal';
import { DeclineRideModal } from '@/components/home/decline-ride-modal';

export default function DriverHomeTab() {
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<RideRequest | null>(null);
  const [showAcceptModal, setShowAcceptModal] = useState(false);
  const [showDeclineModal, setShowDeclineModal] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 900);
    return () => clearTimeout(t);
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
    // TODO: Actually accept
  }, []);

  const confirmDecline = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setShowDeclineModal(false);
    setSelectedRequest(null);
    // TODO: Actually decline
  }, []);
  const handleSos = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    // TODO: trigger SOS
  }, []);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <SafeAreaView edges={['top']}>
        <DriverHeader title="Home" onSos={handleSos} />
      </SafeAreaView>

      {loading ? (
        <HomeSkeleton />
      ) : (
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        <Entrance delay={0}>
          <Pressable onPress={() => router.push('/subscriptions')} style={styles.subBadge}>
            <View style={styles.subBadgeInner}>
              <Ionicons name="star" size={16} color="#d4af37" />
              <Text style={styles.subBadgeText}>Active: Free Trial (47:32:15 remaining)</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={Colors.mutedText} />
          </Pressable>
        </Entrance>

        <Entrance delay={40}>
          <LocationCard location={driverLocation} />
        </Entrance>

        <Entrance delay={80}>
          <EarningsCard
            earnings={todayStats.earnings}
            totalRides={todayStats.totalRides}
            activeTime={todayStats.activeTime}
          />
        </Entrance>

        <Entrance delay={160} style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Nearby Ride Requests</Text>
          <View style={styles.pill}>
            <Text style={styles.pillText}>{rideRequests.length} Active</Text>
          </View>
        </Entrance>

        {rideRequests.map((request, index) => (
          <Entrance key={request.id} delay={240 + index * 80}>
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
        ))}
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
    paddingBottom: Spacing.xl,
    gap: Spacing.lg,
  },
  subBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fffbeb',
    borderColor: '#fef3c7',
    borderWidth: 1,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    marginBottom: Spacing.sm,
  },
  subBadgeInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  subBadgeText: {
    fontFamily: Fonts.bold,
    fontSize: 13,
    color: '#92400e',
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
