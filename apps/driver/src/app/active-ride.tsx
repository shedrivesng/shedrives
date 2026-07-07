import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { completeRide, getRide, type Ride } from '@shedrives/api';
import { MapBackground } from '@shedrives/ui/components/map/map-background';
import { RoutePin } from '@shedrives/ui/components/map/route-pin';
import { RoutePolyline } from '@shedrives/ui/components/map/route-polyline';
import { VehicleMarker } from '@shedrives/ui/components/map/vehicle-marker';
import { useToast } from '@shedrives/ui/components/shared/toast';
import { bearingBetween, metresBetween } from '@shedrives/ui/lib/map-geo';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

import { EndRideModal } from '@/components/rides/end-ride-modal';
import { getRoute, haversineKm, type LatLng } from '@/lib/location';
import { useDriverLocationPublisher } from '@/lib/use-driver-location-publisher';
import { useLiveLocation } from '@/lib/use-live-location';
import { useRiderCancelWatch } from '@/lib/use-rider-cancel-watch';

export default function ActiveRideScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // Keep publishing the driver's live position through the trip so the rider's
  // map tracks the car to the drop-off.
  useDriverLocationPublisher(id, true);
  const [ride, setRide] = useState<Ride | null>(null);
  // Road-following route for the in-progress map. Null until it loads (or if the
  // Directions lookup fails) - we fall back to a straight pickup->drop-off line.
  const [route, setRoute] = useState<LatLng[] | null>(null);
  // Whether the route lookup has finished (success OR failure) - used to hold the
  // opening loader until the directions are ready to draw.
  const [routeLoaded, setRouteLoaded] = useState(false);
  // Safety valve: reveal the map even if the GPS fix is slow/denied, so the
  // loader can never hang forever.
  const [revealTimedOut, setRevealTimedOut] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [ending, setEnding] = useState(false);

  // The driver's REAL position drives the car marker + the map, so the car only
  // moves when the vehicle actually moves - no synthetic time-based glide.
  const live = useLiveLocation();

  const pickup = ride?.pickup ?? 'Pickup point';
  const dropoff = ride?.dropoff ?? 'Drop-off';

  const toast = useToast();

  useEffect(() => {
    if (!id) return;
    getRide(id)
      .then((r) => setRide(r))
      .catch(() => {});
  }, [id]);

  // Fetch the real, road-following route once the ride's coords are known, so the
  // trip map shows the directions to the drop-off (like the rider's map).
  useEffect(() => {
    const r = ride;
    if (r == null) return; // wait for the ride details first
    if (
      r.pickup_lat == null ||
      r.pickup_lng == null ||
      r.dropoff_lat == null ||
      r.dropoff_lng == null
    ) {
      setRouteLoaded(true); // no coords to route - don't hold the loader
      return;
    }
    let active = true;
    getRoute(
      { latitude: r.pickup_lat, longitude: r.pickup_lng },
      { latitude: r.dropoff_lat, longitude: r.dropoff_lng },
    ).then((pts) => {
      if (active) {
        setRoute(pts);
        setRouteLoaded(true);
      }
    });
    return () => {
      active = false;
    };
  }, [ride?.pickup_lat, ride?.pickup_lng, ride?.dropoff_lat, ride?.dropoff_lng]);

  // Hold a loader over the trip screen until everything it needs is on-screen at
  // once: the ride details, the road route, and a first GPS fix. The map still
  // mounts underneath the loader, so the car marker and directions finish drawing
  // behind it and are already there the moment the loader lifts - no pop-in.
  useEffect(() => {
    const t = setTimeout(() => setRevealTimedOut(true), 6000);
    return () => clearTimeout(t);
  }, []);
  const ready = !!ride && routeLoaded && (!!live || revealTimedOut);

  // If the rider cancels mid-trip, drop the driver back to home with a heads-up.
  useRiderCancelWatch(
    id,
    useCallback(() => {
      router.replace('/(tabs)/home');
      toast.show({ message: 'The rider cancelled this ride.', tone: 'info' });
    }, [toast]),
  );

  const pickupCoord: LatLng | null =
    ride?.pickup_lat != null && ride?.pickup_lng != null
      ? { latitude: ride.pickup_lat, longitude: ride.pickup_lng }
      : null;
  const dropCoord: LatLng | null =
    ride?.dropoff_lat != null && ride?.dropoff_lng != null
      ? { latitude: ride.dropoff_lat, longitude: ride.dropoff_lng }
      : null;

  // The car sits at the driver's real GPS position (falling back to the pickup
  // until the first fix arrives); the map follows it.
  const carCoord = live ?? pickupCoord;

  // Point the car the way it's actually driving: bearing between successive GPS
  // fixes (only once it has moved enough to be a real direction, not jitter).
  const [heading, setHeading] = useState(0);
  const lastPos = useRef<LatLng | null>(null);
  useEffect(() => {
    if (!live) return;
    const prev = lastPos.current;
    if (prev && metresBetween(prev, live) >= 12) setHeading(bearingBetween(prev, live));
    lastPos.current = live;
  }, [live?.latitude, live?.longitude]);

  // Trim the route to the part still ahead of the driver so the pink line closes
  // up as they actually drive - based on real position, not an elapsed timer.
  const remaining = useMemo<LatLng[] | null>(() => {
    const base = route ?? (pickupCoord && dropCoord ? [pickupCoord, dropCoord] : null);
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
  }, [route, live?.latitude, live?.longitude, ride?.pickup_lat, ride?.pickup_lng, ride?.dropoff_lat, ride?.dropoff_lng]);

  const confirmEndRide = async () => {
    if (!id || ending) return;
    setEnding(true);
    try {
      // Fixed quoted fare: complete with the fare already locked onto the ride at
      // booking - no live meter to reconcile.
      await completeRide(id);
    } catch {
      // even if the network blips, move on - the summary is informational
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setConfirmOpen(false);
    router.replace({
      pathname: '/ride-summary',
      params: { id: id ?? '', fare: String(ride?.fare ?? 0) },
    });
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <MapBackground centerOn={carCoord} follow>
        {remaining ? <RoutePolyline coordinates={remaining} /> : null}
        {dropCoord ? <RoutePin coordinate={dropCoord} tone="dropoff" label="Drop-off" /> : null}
        {/* The car is a real map marker (not a screen overlay) so it stays glued
            to its GPS position when the driver pans the map, and rotates to face
            the direction of travel. The "In ride" pill floats above it. */}
        {carCoord ? (
          <VehicleMarker
            coordinate={carCoord}
            heading={heading}
            size={56}
            label="In ride"
            source={require('@/assets/images/birdseye-car.png')}
          />
        ) : null}
      </MapBackground>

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

      {/* Trip panel - route only. No timer and no live meter: the fare is the
          fixed amount quoted at booking (shown to the rider at the end). */}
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
          </View>
        </View>
      </SafeAreaView>

      <EndRideModal
        visible={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onEnd={confirmEndRide}
      />

      {/* Opening loader: sits over the map (which is mounting underneath) until
          the ride, route and first GPS fix are all ready. */}
      {!ready ? (
        <View style={styles.loaderOverlay}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loaderText}>Starting your trip…</Text>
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
