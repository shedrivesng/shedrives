import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { cancelRide, getRide, markArrived, startRide, type Ride } from '@shedrives/api';
import { MapBackground } from '@shedrives/ui/components/map/map-background';
import { RoutePin } from '@shedrives/ui/components/map/route-pin';
import { RoutePolyline } from '@shedrives/ui/components/map/route-polyline';
import { VehicleMarker } from '@shedrives/ui/components/map/vehicle-marker';
import { useToast } from '@shedrives/ui/components/shared/toast';
import { bearingBetween, metresBetween } from '@shedrives/ui/lib/map-geo';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { formatDuration } from '@shedrives/ui/lib/format-duration';

import { DirectionsListSheet } from '@/components/rides/directions-list-sheet';
import { RiderDetailsSheet } from '@/components/rides/rider-details-sheet';
import { TurnDirectionsCard } from '@/components/rides/turn-directions-card';
import {
  DRIVER_HERE_KM,
  driveMinutes,
  getRouteWithSteps,
  haversineKm,
  openTurnByTurn,
  type LatLng,
  type TurnStep,
} from '@/lib/location';
import { getRideTypesCached, tierNameFrom } from '@/lib/ride-types-cache';
import { useDriverLocationPublisher } from '@/lib/use-driver-location-publisher';
import { useLiveLocation } from '@/lib/use-live-location';
import { useRiderCancelWatch } from '@/lib/use-rider-cancel-watch';

// How often we recompute directions from the driver's live position (so step 0
// is always the next turn). Throttled so we don't hit Directions on every fix.
const ROUTE_REFRESH_MS = 15000;
const ARRIVAL_COUNTDOWN_S = 120; // 2:00 grace, matching Uber's wait timer

export default function GoToPickupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [ride, setRide] = useState<Ride | null>(null);
  const [tier, setTier] = useState('Standard');
  const [routePts, setRoutePts] = useState<LatLng[] | null>(null);
  const [steps, setSteps] = useState<TurnStep[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [directionsOpen, setDirectionsOpen] = useState(false);
  const [riderSheetOpen, setRiderSheetOpen] = useState(false);
  const [arrived, setArrived] = useState(false);
  const [starting, setStarting] = useState(false);
  const [revealTimedOut, setRevealTimedOut] = useState(false);

  const live = useLiveLocation();
  const toast = useToast();
  // Once-only latch for arrival (set by proximity below, or restored from the
  // ride row if we reopen the screen already 'arrived').
  const arrivedRef = useRef(false);

  // Publish our live position so the rider watches the car approach.
  useDriverLocationPublisher(id, true);

  // If the rider cancels while we head over, bounce home with a heads-up.
  useRiderCancelWatch(
    id,
    useCallback(() => {
      router.replace('/(tabs)/home');
      toast.show({ message: 'The rider cancelled this ride.', tone: 'info' });
    }, [toast]),
  );

  useEffect(() => {
    if (!id) return;
    getRide(id)
      .then((r) => {
        setRide(r);
        // Already marked arrived (e.g. the app restarted at the kerb): restore
        // the arrived UI instead of waiting for GPS to re-prove proximity — a
        // drifting fix could otherwise keep "Start trip" locked forever.
        if (r?.status === 'arrived' && !arrivedRef.current) {
          arrivedRef.current = true;
          setArrived(true);
          setExpanded(true);
        }
      })
      .catch(() => {});
  }, [id]);

  useEffect(() => {
    if (!ride) return;
    getRideTypesCached()
      .then((list) => setTier(tierNameFrom(list, ride.ride_type)))
      .catch(() => {});
  }, [ride?.ride_type]);

  const pickupCoord: LatLng | null =
    ride?.pickup_lat != null && ride?.pickup_lng != null
      ? { latitude: ride.pickup_lat, longitude: ride.pickup_lng }
      : null;

  // Recompute the driver→pickup route (with turn steps) from the live position,
  // throttled. Because the origin is always "where the driver is now", steps[0]
  // is the next maneuver — no per-step geometry tracking needed.
  const liveRef = useRef(live);
  liveRef.current = live;
  const lastFetch = useRef(0);
  useEffect(() => {
    if (!pickupCoord || !live || arrived) return;
    const now = Date.now();
    if (steps.length > 0 && now - lastFetch.current < ROUTE_REFRESH_MS) return;
    lastFetch.current = now;
    let active = true;
    getRouteWithSteps(live, pickupCoord).then(({ points, steps: st }) => {
      if (!active) return;
      if (points.length) setRoutePts(points);
      setSteps(st);
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live?.latitude, live?.longitude, pickupCoord?.latitude, pickupCoord?.longitude, arrived]);

  // Point the car the way it's actually driving.
  const [heading, setHeading] = useState(0);
  const lastPos = useRef<LatLng | null>(null);
  useEffect(() => {
    if (!live) return;
    const prev = lastPos.current;
    if (prev && metresBetween(prev, live) >= 12) setHeading(bearingBetween(prev, live));
    lastPos.current = live;
  }, [live?.latitude, live?.longitude]);

  // Trim the route to what's still ahead of the driver.
  const remaining = useMemo<LatLng[] | null>(() => {
    const base = routePts ?? (live && pickupCoord ? [live, pickupCoord] : null);
    if (!base || base.length === 0) return null;
    if (!live) return base;
    let nearest = 0;
    let best = Infinity;
    for (let i = 0; i < base.length; i++) {
      const d = haversineKm(live, base[i]);
      if (d < best) {
        best = d;
        nearest = i;
      }
    }
    return [live, ...base.slice(nearest)];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routePts, live?.latitude, live?.longitude, pickupCoord?.latitude, pickupCoord?.longitude]);

  // Distance / ETA to the pickup.
  const distToPickupKm = live && pickupCoord ? haversineKm(live, pickupCoord) : null;
  const etaMin = distToPickupKm != null ? driveMinutes(distToPickupKm) : null;

  // Arrived → mark it once (lights up the rider's "Your driver is here"), then
  // start the wait countdown.
  useEffect(() => {
    if (arrivedRef.current || !id) return;
    if (distToPickupKm != null && distToPickupKm <= DRIVER_HERE_KM) {
      arrivedRef.current = true;
      setArrived(true);
      setExpanded(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      markArrived(id).catch(() => {});
    }
  }, [distToPickupKm, id]);

  // Wait countdown + alternating "Rider notified" / "Waiting for rider".
  const [countdown, setCountdown] = useState(ARRIVAL_COUNTDOWN_S);
  const [waitFlip, setWaitFlip] = useState(false);
  useEffect(() => {
    if (!arrived) return;
    const tick = setInterval(() => setCountdown((s) => Math.max(0, s - 1)), 1000);
    const flip = setInterval(() => setWaitFlip((f) => !f), 4000);
    return () => {
      clearInterval(tick);
      clearInterval(flip);
    };
  }, [arrived]);

  // Safety valve so the opening loader can't hang if GPS is slow.
  useEffect(() => {
    const t = setTimeout(() => setRevealTimedOut(true), 6000);
    return () => clearTimeout(t);
  }, []);
  const ready = !!ride && (!!live || revealTimedOut);

  const carCoord = live ?? pickupCoord;
  const firstName = (ride?.rider_name ?? 'Rider').split(' ')[0];

  const start = async () => {
    if (!id || !arrived || starting) return;
    setStarting(true);
    try {
      await startRide(id);
    } catch {
      // proceed regardless; status can be retried on the trip screen
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.replace({ pathname: '/active-ride', params: { id } });
  };

  const cancelWithReason = async (reason: string) => {
    setRiderSheetOpen(false);
    if (id) {
      try {
        await cancelRide(id, reason);
      } catch {
        // best-effort; still leave the ride
      }
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    router.replace('/(tabs)/home');
    toast.show({ message: 'Ride cancelled', tone: 'info' });
  };

  const callRider = () => {
    if (!ride?.rider_phone) return;
    Haptics.selectionAsync();
    Linking.openURL(`tel:${ride.rider_phone}`);
  };

  const mmss = `${Math.floor(countdown / 60)}:${String(countdown % 60).padStart(2, '0')}`;
  const waitLabel = waitFlip ? 'Waiting for rider' : 'Rider notified';

  // Navigation button component to reuse
  const NavigationButton = () => (
    <Pressable
      style={({ pressed }) => [
        styles.navBtn,
        pressed && styles.navBtnPressed,
      ]}
      onPress={() => pickupCoord && openTurnByTurn(pickupCoord)}
      disabled={!pickupCoord}>
      <Ionicons name="locate-outline" size={20} color={Colors.white} />
      <Text style={styles.navText}>Navigate</Text>
    </Pressable>
  );

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <MapBackground centerOn={carCoord} follow>
        {remaining ? <RoutePolyline coordinates={remaining} /> : null}
        {pickupCoord ? (
          <RoutePin coordinate={pickupCoord} variant={arrived ? 'pickupHere' : 'pickup'} />
        ) : null}
        {carCoord ? (
          <VehicleMarker
            coordinate={carCoord}
            heading={heading}
            size={56}
            label={arrived ? "You're here" : 'Heading to pickup'}
            source={require('@/assets/images/birdseye-car.png')}
          />
        ) : null}
      </MapBackground>

      {/* Turn-by-turn card */}
      <SafeAreaView edges={['top']} pointerEvents="box-none" style={styles.topOverlay}>
        <TurnDirectionsCard
          step={steps[0] ?? null}
          destinationLabel={ride?.pickup ? `Near ${ride.pickup}` : 'Pickup point'}
          onPress={() => setDirectionsOpen(true)}
        />
      </SafeAreaView>

      {/* Bottom action card - with navigation button always visible */}
      <SafeAreaView edges={['bottom']} style={styles.bottomWrap}>
        {/* Navigation button - always visible, positioned absolutely */}
        <View style={styles.navBtnWrapper}>
          <NavigationButton />
        </View>

        {!expanded ? (
          // Collapsed peek: time + distance, tap to open contact / start.
          <Pressable style={styles.peek} onPress={() => setExpanded(true)}>
            <View style={styles.grip} />
            <View style={styles.peekRow}>
              <View style={styles.peekMeta}>
                <Ionicons name="time-outline" size={18} color={Colors.primary} />
                <Text style={styles.peekMetaText}>
                  {etaMin != null ? formatDuration(etaMin) : '—'}
                  {distToPickupKm != null ? ` · ${distToPickupKm.toFixed(1)} km` : ''}
                </Text>
              </View>
              <Text style={styles.peekTitle} numberOfLines={1}>
                Picking up {firstName}
              </Text>
              <Ionicons name="chevron-up" size={20} color={Colors.mutedText} />
            </View>
          </Pressable>
        ) : (
          <View style={styles.card}>
            {!arrived ? (
              <Pressable style={styles.cardGripRow} onPress={() => setExpanded(false)} hitSlop={6}>
                <View style={styles.grip} />
              </Pressable>
            ) : (
              <View style={styles.cardGripRow}>
                <View style={styles.grip} />
              </View>
            )}

            {/* Status header */}
            {arrived ? (
              <View style={styles.statusHeader}>
                <Text style={styles.notifiedText}>{waitLabel}</Text>
                <View style={styles.countdownPill}>
                  <Text style={styles.countdownText}>{mmss}</Text>
                </View>
              </View>
            ) : (
              <View style={styles.statusHeader}>
                <Ionicons name="time-outline" size={18} color={Colors.primary} />
                <Text style={styles.statusHeaderText}>
                  {etaMin != null ? formatDuration(etaMin) : '—'}
                  {distToPickupKm != null ? ` · ${distToPickupKm.toFixed(1)} km` : ''}
                </Text>
              </View>
            )}

            {/* Contact row */}
            <View style={styles.contactRow}>
              <Pressable
                style={styles.circleBtn}
                onPress={() => router.push(`/chat/${id}`)}
                hitSlop={6}>
                <Ionicons name="chatbubble-ellipses" size={20} color={Colors.primary} />
              </Pressable>
              <Text style={styles.riderName} numberOfLines={1}>
                {firstName}
              </Text>
              <Pressable
                style={styles.circleBtn}
                onPress={() => setRiderSheetOpen(true)}
                hitSlop={6}>
                <Ionicons name="close" size={20} color={Colors.danger} />
              </Pressable>
            </View>

            {/* Start trip — greyed until the driver is at the pickup */}
            <Pressable
              style={[styles.startBtn, !arrived && styles.startBtnDisabled]}
              onPress={start}
              disabled={!arrived || starting}>
              {starting ? (
                <ActivityIndicator color={Colors.white} />
              ) : (
                <>
                  <Ionicons name="arrow-forward" size={18} color={Colors.white} />
                  <Text style={styles.startText}>Start trip</Text>
                </>
              )}
            </Pressable>
          </View>
        )}
      </SafeAreaView>

      <DirectionsListSheet
        visible={directionsOpen}
        steps={steps}
        destinationLabel={ride?.pickup ?? 'Pickup point'}
        onClose={() => setDirectionsOpen(false)}
      />

      <RiderDetailsSheet
        visible={riderSheetOpen}
        riderName={ride?.rider_name ?? 'Rider'}
        avatarUrl={ride?.rider_avatar_url}
        tier={tier}
        payment={ride?.payment_method === 'transfer' ? 'Bank transfer' : 'Cash'}
        phone={ride?.rider_phone}
        onCall={callRider}
        onCancelWithReason={cancelWithReason}
        onClose={() => setRiderSheetOpen(false)}
      />

      {!ready ? (
        <View style={styles.loaderOverlay}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loaderText}>Setting up your pickup…</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  topOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
  },
  bottomWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: Spacing.lg,
  },
  grip: {
    width: 40,
    height: 4,
    borderRadius: Radius.pill,
    backgroundColor: '#E2E8F0',
    alignSelf: 'center',
  },
  peek: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
    gap: Spacing.md,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  peekRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  peekMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  peekMetaText: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.black,
  },
  peekTitle: {
    flex: 1,
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.mutedText,
    textAlign: 'right',
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    paddingTop: Spacing.xl + Spacing.md,
    paddingBottom: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
    gap: Spacing.lg,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  cardGripRow: {
    alignItems: 'center',
    paddingBottom: Spacing.xs,
  },
  navBtnWrapper: {
    position: 'absolute',
    top: -45, // Positioned to overlap both peek and expanded states
    right: Spacing.md,
    zIndex: 2, // Higher z-index to stay above everything
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
    minWidth: 90,
  },
  navBtnPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.95 }],
  },
  navText: {
    fontFamily: Fonts.bold,
    fontSize: 13,
    color: Colors.white,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  statusHeaderText: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  notifiedText: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  countdownPill: {
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: 3,
  },
  countdownText: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.primary,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  circleBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  riderName: {
    flex: 1,
    textAlign: 'center',
    fontFamily: Fonts.extraBold,
    fontSize: 18,
    color: Colors.black,
  },
  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    height: 54,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
  },
  startBtnDisabled: {
    backgroundColor: '#D9D9D9',
  },
  startText: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.white,
    letterSpacing: 0.3,
  },
  loaderOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    zIndex: 10,
  },
  loaderText: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.mutedText,
  },
});