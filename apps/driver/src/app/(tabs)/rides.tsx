import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useToast } from '@shedrives/ui/components/shared/toast';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

import { LocationPermissionSheet } from '@/components/home/location-permission-sheet';
import { AcceptRideModal } from '@/components/rides/accept-ride-modal';
import { DeclineRideModal } from '@/components/rides/decline-ride-modal';
import { GenderFilterChip, type GenderFilter } from '@/components/rides/gender-filter-chip';
import { RideRequestCard } from '@/components/rides/ride-request-card';
import { RidesSkeleton } from '@/components/rides/rides-skeleton';
import { SortFilterChip } from '@/components/rides/sort-filter-chip';
import { Entrance } from '@/components/shared/entrance';
import { rideRequests, type RideRequest } from '@/data/requests';

type DistanceSort = 'asc' | 'desc' | null;

// distanceMiles arrives as "2.4" — to a comparable number.
const numericDistance = (r: RideRequest) => Number(r.distanceMiles);

export default function RequestsTab() {
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<RideRequest | null>(null);
  const [showAcceptModal, setShowAcceptModal] = useState(false);
  const [showDeclineModal, setShowDeclineModal] = useState(false);
  const [gender, setGender] = useState<GenderFilter>('both');
  const [distanceSort, setDistanceSort] = useState<DistanceSort>(null);
  const [locationSheetVisible, setLocationSheetVisible] = useState(false);
  const { show } = useToast();

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 900);
    return () => clearTimeout(t);
  }, []);

  // Off → nearest first (asc) → furthest first (desc) → back to nearest.
  const toggleDistance = useCallback(() => {
    setDistanceSort((d) => (d === null ? 'asc' : d === 'asc' ? 'desc' : 'asc'));
  }, []);

  // Filter by rider gender, then optionally sort by distance.
  const visibleRequests = useMemo(() => {
    const filtered =
      gender === 'both' ? rideRequests : rideRequests.filter((r) => r.gender === gender);
    if (!distanceSort) return filtered;
    return [...filtered].sort((a, b) =>
      distanceSort === 'asc'
        ? numericDistance(a) - numericDistance(b)
        : numericDistance(b) - numericDistance(a)
    );
  }, [gender, distanceSort]);

  // const handleFilter = useCallback(() => {
  //   Haptics.selectionAsync();
  //   // TODO: open a filter sheet (vehicle type, payment, etc.)
  // }, []);

  const openLocationSheet = useCallback(() => {
    Haptics.selectionAsync();
    setLocationSheetVisible(true);
  }, []);

  const handleLocationAllow = useCallback(() => {
    setLocationSheetVisible(false);
    // TODO: request actual location permission via expo-location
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
    const id = selectedRequest?.id;
    setShowAcceptModal(false);
    setSelectedRequest(null);
    if (id) router.push(`/chat/${id}`);
  }, [selectedRequest]);

  const confirmDecline = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    setShowDeclineModal(false);
    setSelectedRequest(null);
    show({ message: 'Ride declined', tone: 'error' });
  }, [show]);

  const hasRequests = rideRequests.length > 0;

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <SafeAreaView edges={['top']}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title}>Active Requests</Text>
            <Text style={styles.subtitle}>Respond to requests from riders</Text>
          </View>
          {/* <Pressable style={styles.filterButton} onPress={handleFilter} hitSlop={6}>
            <Ionicons name="options-outline" size={16} color={Colors.primary} />
            <Text style={styles.filterText}>Filter</Text>
          </Pressable> */}
        </View>
      </SafeAreaView>

      {loading ? (
        <RidesSkeleton />
      ) : hasRequests ? (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}>
          <Entrance delay={0} style={styles.sectionRow}>
            <View style={styles.activePill}>
              <View style={styles.activeDot} />
              <Text style={styles.activeText}>{visibleRequests.length} Active</Text>
            </View>
            <View style={styles.filterChips}>
              <GenderFilterChip value={gender} onChange={setGender} />
              <SortFilterChip
                label="Distance"
                active={distanceSort !== null}
                direction={distanceSort ?? 'asc'}
                onPress={toggleDistance}
              />
            </View>
          </Entrance>

          {visibleRequests.length === 0 ? (
            <View style={styles.filteredEmpty}>
              <Ionicons name="funnel-outline" size={28} color={Colors.primary} />
              <Text style={styles.filteredEmptyText}>No riders match this filter.</Text>
            </View>
          ) : (
            visibleRequests.map((request, index) => (
              <Entrance key={request.id} delay={80 + index * 60}>
                <RideRequestCard
                  name={request.name}
                  rating={request.rating}
                  price={request.price}
                  distanceMiles={request.distanceMiles}
                  etaMin={request.etaMin}
                  pickup={request.pickup}
                  dropoff={request.dropoff}
                  payment={request.payment}
                  onAccept={() => handleAccept(request)}
                  onDecline={() => handleDecline(request)}
                />
              </Entrance>
            ))
          )}
        </ScrollView>
      ) : (
        <View style={styles.emptyWrap}>
          <View style={styles.emptyIconCircle}>
            <Ionicons name="car-outline" size={36} color={Colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>No active requests</Text>
          <Text style={styles.emptyBody}>
            Go online from the Home tab to start receiving ride requests.
          </Text>
        </View>
      )}

      {/* Location tip */}
      {!loading && hasRequests ? (
        <View style={styles.tip}>
          <View style={styles.tipIcon}>
            <Ionicons name="bulb-outline" size={16} color={Colors.primary} />
          </View>
          <Text style={styles.tipText}>
            <Text style={styles.tipBold}>Tip: </Text>
            Enable location to get the nearest ride requests first.
          </Text>
          <Pressable style={styles.tipAction} onPress={openLocationSheet} hitSlop={6}>
            <Text style={styles.tipActionText}>Enable</Text>
            <Ionicons name="chevron-forward" size={14} color={Colors.primary} />
          </Pressable>
        </View>
      ) : null}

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

      <LocationPermissionSheet
        visible={locationSheetVisible}
        onClose={() => setLocationSheetVisible(false)}
        onAllow={handleLocationAllow}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
  },
  headerText: {
    gap: 2,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 24,
    color: Colors.black,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
  },
  // filterButton: {
  //   flexDirection: 'row',
  //   alignItems: 'center',
  //   gap: 6,
  //   backgroundColor: Colors.pillBackground,
  //   borderRadius: Radius.pill,
  //   paddingHorizontal: Spacing.md,
  //   paddingVertical: 8,
  // },
  // filterText: {
  //   fontFamily: Fonts.semiBold,
  //   fontSize: 13,
  //   color: Colors.primary,
  // },
  scroll: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
    gap: Spacing.lg,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.sm,
    // Keep the gender dropdown above the ride cards that follow it.
    zIndex: 10,
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
  },
  activeText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    color: Colors.primary,
  },
  filterChips: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  filteredEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.xxxl,
  },
  filteredEmptyText: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.mutedText,
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xxl,
    gap: Spacing.md,
  },
  emptyIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  emptyTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 18,
    color: Colors.black,
  },
  emptyBody: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.mutedText,
    textAlign: 'center',
  },
  tip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.md,
  },
  tipIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipText: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 16,
    color: Colors.mutedText,
  },
  tipBold: {
    fontFamily: Fonts.bold,
    color: Colors.primary,
  },
  tipAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  tipActionText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    color: Colors.primary,
  },
});
