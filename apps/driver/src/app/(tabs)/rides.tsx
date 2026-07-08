import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo, useState, type ComponentProps } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  acceptRide,
  getDriverActiveRide,
  listAvailableRequests,
  supabase,
  uniqueTopic,
  type Ride,
} from '@shedrives/api';
import { useToast } from '@shedrives/ui/components/shared/toast';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { formatDuration } from '@shedrives/ui/lib/format-duration';
import { usePullRefresh } from '@shedrives/ui/lib/use-pull-refresh';

import { useDriverStatus } from '@/lib/driver-status';
import { AcceptRideModal } from '@/components/rides/accept-ride-modal';
import { ActiveRideCard } from '@/components/rides/active-ride-card';
import { DeclineRideModal } from '@/components/rides/decline-ride-modal';
import { RideRequestCard } from '@/components/rides/ride-request-card';
import { RidesSkeleton } from '@/components/rides/rides-skeleton';
import { SortFilterChip } from '@/components/rides/sort-filter-chip';
import { Entrance } from '@/components/shared/entrance';
import { getCurrentLocation, hasLocationPermission, haversineKm, type LatLng } from '@/lib/location';
import { useLiveLocation } from '@/lib/use-live-location';
import { type RideRequest } from '@/data/requests';
import { getUpcomingPickup, type UpcomingPickup } from '@/data/scheduled-rides';

type DistanceSort = 'asc' | 'desc' | null;

// distanceMiles arrives as "2.4" — to a comparable number ('—' → NaN, sorts last).
const numericDistance = (r: RideRequest) => Number(r.distanceMiles);

// Rough driving minutes for the driver→pickup approach (straight-line scaled for
// roads at a typical city speed). Mirrors the rider's ETA estimate.
function approachMinutes(distanceKm: number): number {
  return Math.max(1, Math.round((distanceKm * 1.3) / 26 * 60));
}

// "4:30 PM" for an upcoming scheduled pickup.
function formatPickupClock(iso: string | null): string {
  if (!iso) return 'soon';
  return new Date(iso).toLocaleTimeString('en-NG', { hour: 'numeric', minute: '2-digit' });
}

// Whole minutes until the pickup (0 once it's due). Null without a real time.
function minutesUntilPickup(iso: string | null): number | null {
  if (!iso) return null;
  return Math.max(0, Math.round((new Date(iso).getTime() - Date.now()) / 60000));
}

// Map a real ride row to the card/modal view-model. Riders are all female in a
// women-only app, and don't carry a rating yet, so those are fixed. Distance and
// ETA are the driver's approach to the PICKUP (from their live GPS) - i.e. how
// far the rider is from the driver - NOT the trip length.
function toRequest(r: Ride, driverLoc: LatLng | null): RideRequest {
  const pickupCoord =
    r.pickup_lat != null && r.pickup_lng != null
      ? { latitude: r.pickup_lat, longitude: r.pickup_lng }
      : null;
  const approachKm = driverLoc && pickupCoord ? haversineKm(driverLoc, pickupCoord) : null;
  return {
    id: r.id,
    name: r.rider_name ?? 'Rider',
    avatarUrl: r.rider_avatar_url ?? null,
    rating: 5.0,
    price: `₦${(r.fare ?? 0).toLocaleString()}`,
    distanceMiles: approachKm != null ? approachKm.toFixed(1) : '-',
    etaMin: approachKm != null ? approachMinutes(approachKm) : 0,
    pickup: r.pickup ?? '-',
    dropoff: r.dropoff ?? '-',
    payment: r.payment_method === 'transfer' ? 'Transfer' : 'Cash',
    gender: 'female',
  };
}

export default function RequestsTab() {
  const [rows, setRows] = useState<Ride[]>([]);
  const [activeRide, setActiveRide] = useState<Ride | null>(null);
  // A confirmed scheduled pickup coming up within 30 min. While set (and no ride
  // is active), new requests are paused so the driver stays free for it.
  const [upcoming, setUpcoming] = useState<UpcomingPickup | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<RideRequest | null>(null);
  const [showAcceptModal, setShowAcceptModal] = useState(false);
  const [showDeclineModal, setShowDeclineModal] = useState(false);
  const [distanceSort, setDistanceSort] = useState<DistanceSort>(null);
  const [locationEnabled, setLocationEnabled] = useState(false);
  const { online, onBreak } = useDriverStatus();
  const { show } = useToast();
  const driverLoc = useLiveLocation();

  // Card view-models, recomputed as the driver moves so each pickup's "away"
  // distance/ETA stays live.
  const requests = useMemo(() => rows.map((r) => toRequest(r, driverLoc)), [rows, driverLoc]);
  // (The new-request chime is app-wide — see useRequestChimeWatch in _layout.)

  // Pull the driver's active ride (if any) + open requests; silent on poll.
  // While a ride is active the tab shows only that ride — a driver handles one
  // ride at a time, so the available list is hidden.
  const load = useCallback(async () => {
    try {
      const active = await getDriverActiveRide();
      setActiveRide(active);
      // An active ride always shows. Otherwise new requests are suppressed while
      // the driver is offline or on a break — mirroring the Home controls.
      if (active || !online || onBreak) {
        setRows([]);
        setUpcoming(null);
      } else {
        // A confirmed scheduled pickup coming up soon pauses new requests so the
        // driver isn't mid-trip when it's time to head there.
        const up = await getUpcomingPickup();
        setUpcoming(up);
        setRows(up ? [] : await listAvailableRequests());
      }
    } catch {
      // keep current state on a transient error
    } finally {
      setLoading(false);
    }
  }, [online, onBreak]);

  // Load on focus and poll while the tab is open so new requests show up.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      load();
      // Hide the "enable location" tip if it's already granted.
      hasLocationPermission().then((granted) => {
        if (active) setLocationEnabled(granted);
      });
      // Realtime: any ride change (new request, claim, completion) → refetch.
      const channel = supabase
        .channel(uniqueTopic('driver-requests'))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'rides' }, () => {
          if (active) load();
        })
        .subscribe();
      // Safety refetch in case a realtime event is ever missed.
      const t = setInterval(() => {
        if (active) load();
      }, 20000);
      return () => {
        active = false;
        clearInterval(t);
        supabase.removeChannel(channel);
      };
    }, [load]),
  );

  const { refreshing, onRefresh } = usePullRefresh(load);

  // Off → nearest first (asc) → furthest first (desc) → back to nearest.
  const toggleDistance = useCallback(() => {
    setDistanceSort((d) => (d === null ? 'asc' : d === 'asc' ? 'desc' : 'asc'));
  }, []);

  const visibleRequests = useMemo(() => {
    if (!distanceSort) return requests;
    return [...requests].sort((a, b) =>
      distanceSort === 'asc'
        ? numericDistance(a) - numericDistance(b)
        : numericDistance(b) - numericDistance(a),
    );
  }, [requests, distanceSort]);

  // Fire the OS's native location prompt directly (no custom pre-prompt sheet).
  const enableLocation = useCallback(async () => {
    Haptics.selectionAsync();
    const pos = await getCurrentLocation();
    if (pos) setLocationEnabled(true);
  }, []);

  const handleAccept = useCallback((request: RideRequest) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedRequest(request);
    setShowAcceptModal(true);
  }, []);

  // Claim the ride in the backend, then move into the chat / active-ride flow.
  const confirmAccept = useCallback(async () => {
    const id = selectedRequest?.id;
    setShowAcceptModal(false);
    if (!id) return;
    try {
      const ride = await acceptRide(id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setSelectedRequest(null);
      setActiveRide(ride); // surfaces it as the tab's "Active" ride
      router.push(`/chat/${id}`);
    } catch (e) {
      setSelectedRequest(null);
      show({
        message: e instanceof Error ? e.message : 'Could not accept this ride.',
        tone: 'error',
      });
      load(); // it may have just been taken - refresh the list
    }
  }, [selectedRequest, show, load]);

  // Decline just hides it locally (no backend "decline" concept yet).
  const confirmDecline = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    const id = selectedRequest?.id;
    setShowDeclineModal(false);
    setSelectedRequest(null);
    if (id) setRows((rs) => rs.filter((r) => r.id !== id));
    show({ message: 'Ride declined', tone: 'error' });
  }, [selectedRequest, show]);

  // Resume the active ride: in_progress → the live trip screen, otherwise back
  // to chat to coordinate / start it.
  const continueActiveRide = useCallback(() => {
    if (!activeRide) return;
    Haptics.selectionAsync();
    if (activeRide.status === 'in_progress') {
      router.push({ pathname: '/active-ride', params: { id: activeRide.id } });
    } else {
      router.push(`/chat/${activeRide.id}`);
    }
  }, [activeRide]);

  const activeStatusLabel =
    activeRide?.status === 'in_progress'
      ? 'Trip in progress'
      : activeRide?.status === 'arrived'
        ? 'At pickup'
        : 'Heading to pickup';

  const hasRequests = requests.length > 0;
  const upcomingMins = upcoming ? minutesUntilPickup(upcoming.scheduledFor) : null;

  // Why the request list is empty — drives the empty-state copy/icon.
  const emptyState: {
    icon: ComponentProps<typeof Ionicons>['name'];
    title: string;
    body: string;
  } = onBreak
    ? {
        icon: 'hand-left-outline',
        title: "You're on a break",
        body: "You won't receive new requests until you end your break from the Home tab.",
      }
    : !online
      ? {
          icon: 'power-outline',
          title: "You're offline",
          body: 'Go online from the Home tab to start receiving ride requests.',
        }
      : {
          icon: 'car-outline',
          title: 'No available rides',
          body: 'New ride requests from riders will appear here.',
        };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <SafeAreaView edges={['top']}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title}>{activeRide ? 'Active Rides' : 'Available Rides'}</Text>
            <Text style={styles.subtitle}>
              {activeRide ? 'Your current ride' : 'Respond to requests from riders'}
            </Text>
          </View>
        </View>
      </SafeAreaView>

      {loading ? (
        <RidesSkeleton />
      ) : activeRide ? (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
          }>
          <Entrance delay={0}>
            <ActiveRideCard
              riderName={activeRide.rider_name ?? 'Rider'}
              avatarUrl={activeRide.rider_avatar_url}
              pickup={activeRide.pickup ?? '-'}
              dropoff={activeRide.dropoff ?? '-'}
              price={`₦${(activeRide.fare ?? 0).toLocaleString()}`}
              statusLabel={activeStatusLabel}
              onContinue={continueActiveRide}
            />
          </Entrance>
          <Text style={styles.oneRideNote}>
            You can take a new request once this ride is finished.
          </Text>
        </ScrollView>
      ) : hasRequests ? (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
          }>
          <Entrance delay={0} style={styles.sectionRow}>
            <View style={styles.activePill}>
              <View style={styles.activeDot} />
              <Text style={styles.activeText}>{visibleRequests.length} Available</Text>
            </View>
            <View style={styles.filterChips}>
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
                  avatarUrl={request.avatarUrl}
                  price={request.price}
                  distanceMiles={request.distanceMiles}
                  etaMin={request.etaMin}
                  pickup={request.pickup}
                  dropoff={request.dropoff}
                  payment={request.payment}
                  onPress={() => handleAccept(request)}
                />
              </Entrance>
            ))
          )}
        </ScrollView>
      ) : upcoming ? (
        <View style={styles.emptyWrap}>
          <View style={styles.upcomingCard}>
            <View style={styles.upcomingIcon}>
              <Ionicons name="time-outline" size={26} color={Colors.primary} />
            </View>
            <Text style={styles.upcomingTitle}>
              Scheduled pickup at {formatPickupClock(upcoming.scheduledFor)}
            </Text>
            {upcomingMins != null ? (
              <Text style={styles.upcomingWhen}>
                {upcomingMins > 0 ? `in about ${formatDuration(upcomingMins)}` : 'starting now'}
              </Text>
            ) : null}
            <View style={styles.upcomingRoute}>
              <Text style={styles.upcomingRouteText} numberOfLines={1}>
                {upcoming.pickup}
              </Text>
              <Ionicons name="arrow-forward" size={14} color={Colors.mutedText} />
              <Text style={styles.upcomingRouteText} numberOfLines={1}>
                {upcoming.dropoff}
              </Text>
            </View>
            <View style={styles.upcomingNote}>
              <Ionicons name="pause-circle-outline" size={16} color={Colors.primary} />
              <Text style={styles.upcomingNoteText}>
                New requests are paused so you&apos;re free for this pickup. It starts
                automatically at pickup time.
              </Text>
            </View>
          </View>
        </View>
      ) : (
        <View style={styles.emptyWrap}>
          <View style={styles.emptyIconCircle}>
            <Ionicons name={emptyState.icon} size={36} color={Colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>{emptyState.title}</Text>
          <Text style={styles.emptyBody}>{emptyState.body}</Text>
        </View>
      )}

      {/* Location tip - only while no active ride and location isn't enabled */}
      {!loading && !activeRide && hasRequests && !locationEnabled ? (
        <View style={styles.tip}>
          <View style={styles.tipIcon}>
            <Ionicons name="bulb-outline" size={16} color={Colors.primary} />
          </View>
          <Text style={styles.tipText}>
            <Text style={styles.tipBold}>Tip: </Text>
            Enable location to get the nearest ride requests first.
          </Text>
          <Pressable style={styles.tipAction} onPress={enableLocation} hitSlop={6}>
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
        onDecline={() => {
          setShowAcceptModal(false);
          setShowDeclineModal(true);
        }}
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
  oneRideNote: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
    textAlign: 'center',
    paddingHorizontal: Spacing.md,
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
  upcomingCard: {
    alignItems: 'center',
    gap: Spacing.sm,
    width: '100%',
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.pillBackground,
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.lg,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 12,
    elevation: 3,
  },
  upcomingIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
  upcomingTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 18,
    color: Colors.black,
    textAlign: 'center',
  },
  upcomingWhen: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.primary,
  },
  upcomingRoute: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: Spacing.xs,
  },
  upcomingRouteText: {
    flexShrink: 1,
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.darkGray,
  },
  upcomingNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    marginTop: Spacing.sm,
  },
  upcomingNoteText: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.darkGray,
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
