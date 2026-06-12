import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { completeRide, getRide, type Ride } from '@shedrives/api';
import { MapBackground } from '@shedrives/ui/components/map/map-background';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

import { EndRideModal } from '@/components/rides/end-ride-modal';
import { FARE_PER_MIN, fareForSeconds, formatClock } from '@/lib/fare';

export default function ActiveRideScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [ride, setRide] = useState<Ride | null>(null);
  const pickup = ride?.pickup ?? 'Pickup point';
  const dropoff = ride?.dropoff ?? 'Drop-off';

  const [seconds, setSeconds] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [ending, setEnding] = useState(false);
  const startedAt = useRef(Date.now());

  useEffect(() => {
    if (!id) return;
    getRide(id)
      .then((r) => setRide(r))
      .catch(() => {});
  }, [id]);

  useEffect(() => {
    const interval = setInterval(() => {
      setSeconds(Math.floor((Date.now() - startedAt.current) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const confirmEndRide = async () => {
    if (!id || ending) return;
    setEnding(true);
    try {
      await completeRide(id);
    } catch {
      // even if the network blips, move on — the summary is informational
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setConfirmOpen(false);
    router.replace({ pathname: '/ride-summary', params: { id: id ?? '', seconds: String(seconds) } });
  };

  const fare = fareForSeconds(seconds);

  // Glide the car from pickup toward drop-off over the estimated trip length.
  // The car pin is screen-centered, so panning the map makes it "drive".
  const carCoord = useMemo(() => {
    if (
      ride?.pickup_lat == null ||
      ride?.pickup_lng == null ||
      ride?.dropoff_lat == null ||
      ride?.dropoff_lng == null
    ) {
      return null;
    }
    const total = Math.max((ride.duration_min ?? 10) * 60, 60);
    const t = Math.min(seconds / total, 1);
    return {
      latitude: ride.pickup_lat + (ride.dropoff_lat - ride.pickup_lat) * t,
      longitude: ride.pickup_lng + (ride.dropoff_lng - ride.pickup_lng) * t,
    };
  }, [ride, seconds]);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <MapBackground centerOn={carCoord} follow />

      {/* Vehicle marker pinned to the centre of the map */}
      <View style={styles.markerLayer} pointerEvents="none">
        <View style={styles.carPin}>
          <Ionicons name="car-sport" size={24} color={Colors.white} />
        </View>
      </View>

      <SafeAreaView edges={['top']} pointerEvents="box-none" style={styles.topOverlay}>
        <View style={styles.topRow} pointerEvents="box-none">
          <View style={styles.statusPill}>
            <View style={styles.statusDot} />
            <Text style={styles.statusText}>Trip in progress</Text>
          </View>
          <Pressable style={styles.endBtn} onPress={() => setConfirmOpen(true)} hitSlop={6}>
            <Ionicons name="stop-circle" size={16} color={Colors.white} />
            <Text style={styles.endText}>End ride</Text>
          </Pressable>
        </View>
      </SafeAreaView>

      {/* Live fare panel */}
      <SafeAreaView edges={['bottom']} style={styles.bottomWrap}>
        <View style={styles.fareCard}>
          <View style={styles.routeRow}>
            <View style={styles.routeBlock}>
              <View style={styles.routeItem}>
                <View style={styles.timeline}>
                  <View style={styles.dotPickup} />
                  <View style={styles.connector} />
                </View>
                <Text style={styles.routeText} numberOfLines={1}>{pickup}</Text>
              </View>
              <View style={styles.routeItem}>
                <View style={styles.timeline}>
                  <Ionicons name="location" size={16} color={Colors.primary} />
                </View>
                <Text style={styles.routeText} numberOfLines={1}>{dropoff}</Text>
              </View>
            </View>
            <View style={styles.ratePill}>
              <Text style={styles.rateText}>₦{FARE_PER_MIN}/min</Text>
            </View>
          </View>

          <View style={styles.fareRow}>
            <View style={styles.fareItem}>
              <Text style={styles.fareLabel}>Elapsed</Text>
              <Text style={styles.fareValue}>{formatClock(seconds)}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.fareItem}>
              <Text style={styles.fareLabel}>Fare so far</Text>
              <Text style={[styles.fareValue, styles.fareAmount]}>
                ₦{fare.toLocaleString()}
              </Text>
            </View>
          </View>

          <View style={styles.fareNoteRow}>
            <Ionicons name="information-circle-outline" size={14} color={Colors.mutedText} />
            <Text style={styles.fareNote}>
              Fare is time-based, so any time spent in traffic is added
              automatically — the rider sees the same breakdown.
            </Text>
          </View>
        </View>
      </SafeAreaView>

      <EndRideModal
        visible={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onEnd={confirmEndRide}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  markerLayer: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  carPin: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: Colors.white,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  topOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.white,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: Colors.success,
  },
  statusText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    color: Colors.black,
  },
  endBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.danger,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  endText: {
    fontFamily: Fonts.bold,
    fontSize: 13,
    color: Colors.white,
  },
  bottomWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: Spacing.xl,
  },
  fareCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    gap: Spacing.lg,
    marginBottom: Spacing.lg,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  routeBlock: {
    flex: 1,
    gap: Spacing.sm,
  },
  routeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  timeline: {
    width: 16,
    alignItems: 'center',
  },
  dotPickup: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  connector: {
    width: 2,
    height: 14,
    backgroundColor: Colors.inputBorder,
    marginTop: 2,
  },
  routeText: {
    flex: 1,
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
  },
  ratePill: {
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
  },
  rateText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.primary,
  },
  fareRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  fareItem: {
    flex: 1,
    gap: 4,
  },
  fareLabel: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.mutedText,
  },
  fareValue: {
    fontFamily: Fonts.extraBold,
    fontSize: 24,
    color: Colors.black,
  },
  fareAmount: {
    color: Colors.primary,
  },
  divider: {
    width: 1,
    height: 36,
    backgroundColor: Colors.inputBorder,
    marginHorizontal: Spacing.lg,
  },
  fareNoteRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.inputBorder,
  },
  fareNote: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 17,
    color: Colors.mutedText,
  },
});
