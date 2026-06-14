import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  completeRide,
  effectiveRatePerMin,
  getRide,
  isInTraffic,
  ratePerMinuteFor,
  type Ride,
} from '@shedrives/api';
import { MapBackground } from '@shedrives/ui/components/map/map-background';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

import { EndRideModal } from '@/components/rides/end-ride-modal';
import { formatClock, smoothSpeed } from '@/lib/fare';
import { haversineKm, type LatLng } from '@/lib/location';
import { useGpsSpeedKmh } from '@/lib/use-trip-speed';

export default function ActiveRideScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [ride, setRide] = useState<Ride | null>(null);
  const pickup = ride?.pickup ?? 'Pickup point';
  const dropoff = ride?.dropoff ?? 'Drop-off';

  const [seconds, setSeconds] = useState(0);
  const [fare, setFare] = useState(0);
  const [inTraffic, setInTraffic] = useState(false);
  // Dev-only meter diagnostics: the smoothed speed and whether it came from real
  // GPS or the simulated trip glide. Lets us confirm the GPS path is live while
  // testing on a single device. Stripped from release builds via __DEV__.
  const [debug, setDebug] = useState<{ speed: number | null; source: 'gps' | 'sim' | 'none' }>({
    speed: null,
    source: 'none',
  });
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [ending, setEnding] = useState(false);
  const startedAt = useRef(Date.now());

  // Latest values the meter interval reads without re-subscribing itself.
  const rideRef = useRef<Ride | null>(null);
  rideRef.current = ride;
  const fareRef = useRef(0); // accumulated naira (fractional); rounded for display
  const speedWindow = useRef<(number | null)[]>([]); // recent speed samples (km/h)
  const getGpsSpeed = useGpsSpeedKmh();

  // The tier's per-minute rate, locked onto the ride at booking (fallback by id).
  const perMinute = ride?.rate_per_min ?? ratePerMinuteFor(ride?.ride_type);

  useEffect(() => {
    if (!id) return;
    getRide(id)
      .then((r) => setRide(r))
      .catch(() => {});
  }, [id]);

  // Interpolated trip position at elapsed second `t` — drives both the car pin
  // and the simulated speed the meter falls back to when GPS is flat.
  const posAt = useCallback((t: number): LatLng | null => {
    const r = rideRef.current;
    if (
      r?.pickup_lat == null ||
      r?.pickup_lng == null ||
      r?.dropoff_lat == null ||
      r?.dropoff_lng == null
    ) {
      return null;
    }
    const total = Math.max((r.duration_min ?? 10) * 60, 60);
    const frac = Math.min(Math.max(t, 0) / total, 1);
    return {
      latitude: r.pickup_lat + (r.dropoff_lat - r.pickup_lat) * frac,
      longitude: r.pickup_lng + (r.dropoff_lng - r.pickup_lng) * frac,
    };
  }, []);

  // The fare meter. Every second we pick a speed (real GPS when the device is
  // moving, else the simulated trip speed), smooth it to kill jitter, and accrue
  // the minute rate — halved while in slow traffic (below 15 km/h).
  useEffect(() => {
    const interval = setInterval(() => {
      const t = Math.floor((Date.now() - startedAt.current) / 1000);
      setSeconds(t);

      const r = rideRef.current;
      if (!r) return; // hold off billing until the locked rate has loaded

      // Simulated speed from the glide: km travelled in the last second → km/h.
      const cur = posAt(t);
      const prev = posAt(t - 1);
      const simKmh = cur && prev ? haversineKm(prev, cur) * 3600 : null;

      // Prefer a real GPS reading; fall back to the simulated trip speed.
      const gps = getGpsSpeed();
      const sample = gps != null ? gps : simKmh;

      const window = speedWindow.current;
      window.push(sample);
      if (window.length > 5) window.shift();
      const speed = smoothSpeed(window);

      const rate = effectiveRatePerMin(r.rate_per_min ?? ratePerMinuteFor(r.ride_type), speed);
      fareRef.current += rate / 60;
      setFare(Math.round(fareRef.current));
      setInTraffic(isInTraffic(speed));

      if (__DEV__) {
        setDebug({ speed, source: gps != null ? 'gps' : simKmh != null ? 'sim' : 'none' });
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [getGpsSpeed, posAt]);

  const confirmEndRide = async () => {
    if (!id || ending) return;
    setEnding(true);
    const finalFare = Math.round(fareRef.current);
    try {
      await completeRide(id, finalFare);
    } catch {
      // even if the network blips, move on — the summary is informational
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setConfirmOpen(false);
    router.replace({
      pathname: '/ride-summary',
      params: { id: id ?? '', seconds: String(seconds), fare: String(finalFare) },
    });
  };

  // Rate shown in the pill — halved while in slow traffic.
  const shownRate = inTraffic ? Math.round(perMinute * 0.5) : perMinute;

  // Car pin position, re-derived from the elapsed seconds each render.
  const carCoord = posAt(seconds);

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

        {/* Dev-only meter diagnostics — remove once GPS metering is verified. */}
        {__DEV__ ? (
          <View style={styles.debugPill}>
            <Ionicons name="speedometer-outline" size={13} color={Colors.white} />
            <Text style={styles.debugText}>
              {debug.speed != null ? `${debug.speed.toFixed(1)} km/h` : '— km/h'} ·{' '}
              {debug.source === 'gps'
                ? 'real GPS'
                : debug.source === 'sim'
                  ? 'sim fallback'
                  : 'no signal'}
            </Text>
          </View>
        ) : null}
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
            <View style={[styles.ratePill, inTraffic && styles.ratePillTraffic]}>
              <Text style={[styles.rateText, inTraffic && styles.rateTextTraffic]}>
                ₦{shownRate}/min
              </Text>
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
            <Ionicons
              name={inTraffic ? 'car' : 'information-circle-outline'}
              size={14}
              color={inTraffic ? Colors.warning : Colors.mutedText}
            />
            <Text style={styles.fareNote}>
              {inTraffic
                ? 'Slow traffic detected (below 15 km/h) — billing at half rate.'
                : 'Time-based fare. Any stretch below 15 km/h is billed at half rate automatically.'}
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
  debugPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: Spacing.sm,
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: 5,
  },
  debugText: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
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
  ratePillTraffic: {
    backgroundColor: Colors.warning,
  },
  rateText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.primary,
  },
  rateTextTraffic: {
    color: Colors.white,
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
