import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@shedrives/ui/components/shared/screen-header';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

import { AcceptRideModal } from '@/components/home/accept-ride-modal';
import { DeclineRideModal } from '@/components/home/decline-ride-modal';
import { RideRequestCard } from '@/components/home/ride-request-card';
import { RidesSkeleton } from '@/components/rides/rides-skeleton';
import { SortFilterChip } from '@/components/rides/sort-filter-chip';
import { Entrance } from '@/components/shared/entrance';
import { rideRequests, type RideRequest } from '@/data/home';

type SortKey = 'price' | 'distance';
type SortDir = 'asc' | 'desc';

// price arrives as "₦1,820"; distanceMiles as "2.4" — strip to a comparable number.
const numericPrice = (r: RideRequest) => Number(r.price.replace(/[^\d.]/g, ''));
const numericDistance = (r: RideRequest) => Number(r.distanceMiles);

export default function RequestsTab() {
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<RideRequest | null>(null);
  const [showAcceptModal, setShowAcceptModal] = useState(false);
  const [showDeclineModal, setShowDeclineModal] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 900);
    return () => clearTimeout(t);
  }, []);

  // Tap an inactive chip to sort ascending; tap the active one to flip direction.
  const toggleSort = useCallback((key: SortKey) => {
    setSortKey((prevKey) => {
      if (prevKey === key) {
        setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
        return prevKey;
      }
      setSortDir('asc');
      return key;
    });
  }, []);

  const sortedRequests = useMemo(() => {
    if (!sortKey) return rideRequests;
    const value = sortKey === 'price' ? numericPrice : numericDistance;
    return [...rideRequests].sort((a, b) =>
      sortDir === 'asc' ? value(a) - value(b) : value(b) - value(a)
    );
  }, [sortKey, sortDir]);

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

  const hasRequests = rideRequests.length > 0;

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <SafeAreaView edges={['top']}>
        <ScreenHeader title="Active Requests" />
      </SafeAreaView>

      {loading ? (
        <RidesSkeleton />
      ) : hasRequests ? (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}>
          <Entrance delay={0} style={styles.sectionRow}>
            <View style={styles.filterChips}>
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
            <View style={styles.pill}>
              <Text style={styles.pillText}>{rideRequests.length} Active</Text>
            </View>
          </Entrance>

          {sortedRequests.map((request, index) => (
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
          ))}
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
    marginTop: Spacing.sm,
  },
  filterChips: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  sectionTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 18,
    color: Colors.black,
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
});
