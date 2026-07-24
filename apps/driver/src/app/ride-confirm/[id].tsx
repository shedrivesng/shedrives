import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { acceptRide, getRide, type Ride } from '@shedrives/api';
import { MapBackground } from '@shedrives/ui/components/map/map-background';
import { RoutePin } from '@shedrives/ui/components/map/route-pin';
import { RoutePolyline } from '@shedrives/ui/components/map/route-polyline';
import { VehicleMarker } from '@shedrives/ui/components/map/vehicle-marker';
import { useToast } from '@shedrives/ui/components/shared/toast';
import { regionForCoords } from '@shedrives/ui/lib/map-geo';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { formatDuration } from '@shedrives/ui/lib/format-duration';

import { dismissRequest } from '@/lib/dismissed-requests';
import { driveMinutes, getRoute, haversineKm, type LatLng } from '@/lib/location';
import { getRideTypesCached, tierNameFrom } from '@/lib/ride-types-cache';
import { useLiveLocation } from '@/lib/use-live-location';

export default function RideConfirmScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [ride, setRide] = useState<Ride | null>(null);
  const [tier, setTier] = useState('Standard');
  // Approach (driver→pickup) and trip (pickup→drop-off) road lines, for the
  // Uber-style "you → pickup → destination" preview.
  const [approach, setApproach] = useState<LatLng[] | null>(null);
  const [trip, setTrip] = useState<LatLng[] | null>(null);
  const [accepting, setAccepting] = useState(false);
  const live = useLiveLocation();
  const toast = useToast();

  useEffect(() => {
    if (!id) return;
    getRide(id)
      .then((r) => setRide(r))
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
  const dropCoord: LatLng | null =
    ride?.dropoff_lat != null && ride?.dropoff_lng != null
      ? { latitude: ride.dropoff_lat, longitude: ride.dropoff_lng }
      : null;

  // Trip route (pickup → drop-off).
  useEffect(() => {
    if (!pickupCoord || !dropCoord) return;
    let active = true;
    getRoute(pickupCoord, dropCoord).then((pts) => {
      if (active && pts) setTrip(pts);
    });
    return () => {
      active = false;
    };
  }, [pickupCoord?.latitude, pickupCoord?.longitude, dropCoord?.latitude, dropCoord?.longitude]);

  // Approach route (driver → pickup), once we have a GPS fix.
  useEffect(() => {
    if (!live || !pickupCoord) return;
    let active = true;
    getRoute(live, pickupCoord).then((pts) => {
      if (active && pts) setApproach(pts);
    });
    return () => {
      active = false;
    };
    // Only recompute the approach on the first fix / pickup change — not every
    // GPS tick (this is a static preview, not live nav).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickupCoord?.latitude, pickupCoord?.longitude, !!live]);

  // Frame the whole journey with room for the bottom card.
  const region = useMemo(() => {
    const pts: (LatLng | null)[] = [live, pickupCoord, dropCoord, ...(trip ?? []), ...(approach ?? [])];
    return regionForCoords(pts, { bottomInsetFraction: 0.42, minDelta: 0.01 });
  }, [live, pickupCoord, dropCoord, trip, approach]);

  const approachKm = live && pickupCoord ? haversineKm(live, pickupCoord) : null;
  const approachMin = approachKm != null ? driveMinutes(approachKm) : null;

  const accept = async () => {
    if (!id || accepting) return;
    setAccepting(true);
    try {
      await acceptRide(id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace(`/go-to-pickup/${id}`);
    } catch (e) {
      setAccepting(false);
      toast.show({
        message: e instanceof Error ? e.message : 'Could not accept this ride.',
        tone: 'error',
      });
      router.back();
    }
  };

  const decline = () => {
    if (id) dismissRequest(id);
    Haptics.selectionAsync();
    router.back();
  };

  if (!ride) {
    return (
      <View style={styles.loader}>
        <StatusBar style="dark" />
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <MapBackground region={region ?? undefined}>
        {approach ? <RoutePolyline coordinates={approach} /> : null}
        {trip ? <RoutePolyline coordinates={trip} /> : null}
        {pickupCoord ? <RoutePin coordinate={pickupCoord} variant="pickup" /> : null}
        {dropCoord ? <RoutePin coordinate={dropCoord} variant="dropoff" /> : null}
        {live ? (
          <VehicleMarker
            coordinate={live}
            size={52}
            label="You"
            source={require('@/assets/images/birdseye-car.png')}
          />
        ) : null}
      </MapBackground>

      {/* Back (peek without dismissing) */}
      <SafeAreaView edges={['top']} pointerEvents="box-none" style={styles.topOverlay}>
        <Pressable style={styles.backBtn} onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={Colors.black} />
        </Pressable>
      </SafeAreaView>

      {/* Fare + route + accept/decline */}
      <SafeAreaView edges={['bottom']} style={styles.sheetWrap}>
        <View style={styles.sheet}>
          <View style={styles.headRow}>
            <View style={styles.tierPill}>
              <Text style={styles.tierText}>{tier}</Text>
            </View>
            <Text style={styles.fare}>₦{(ride.fare ?? 0).toLocaleString()}</Text>
          </View>

          <View style={styles.legs}>
            <View style={styles.leg}>
              <View style={styles.timelineCol}>
                <Ionicons name="arrow-down" size={16} color={Colors.primary} />
                <View style={styles.connector} />
              </View>
              <View style={styles.legText}>
                <Text style={styles.legHeadline}>
                  {approachMin != null && approachKm != null
                    ? `${formatDuration(approachMin)} (${approachKm.toFixed(1)} km) away`
                    : 'Pickup'}
                </Text>
                <Text style={styles.legAddress} numberOfLines={1}>
                  {ride.pickup ?? '-'}
                </Text>
              </View>
            </View>
            <View style={styles.leg}>
              <View style={styles.timelineCol}>
                <Ionicons name="arrow-up" size={16} color={Colors.mutedText} />
              </View>
              <View style={styles.legText}>
                <Text style={styles.legHeadline}>
                  {ride.duration_min != null && ride.distance_km != null
                    ? `${formatDuration(ride.duration_min)} (${ride.distance_km.toFixed(1)} km) trip`
                    : 'Drop-off'}
                </Text>
                <Text style={styles.legAddress} numberOfLines={1}>
                  {ride.dropoff ?? '-'}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.paymentRow}>
            <Ionicons name="wallet-outline" size={16} color={Colors.mutedText} />
            <Text style={styles.paymentText}>
              {ride.payment_method === 'transfer' ? 'Bank transfer' : 'Cash'}
            </Text>
          </View>

          <Pressable
            style={({ pressed }) => [styles.accept, pressed && styles.acceptPressed, accepting && styles.acceptDisabled]}
            onPress={accept}
            disabled={accepting}>
            {accepting ? (
              <ActivityIndicator color={Colors.white} />
            ) : (
              <Text style={styles.acceptText}>Accept ride</Text>
            )}
          </Pressable>
          <Pressable style={styles.declineBtn} onPress={decline} disabled={accepting} hitSlop={6}>
            <Ionicons name="close" size={18} color={Colors.danger} />
            <Text style={styles.declineText}>Decline</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  loader: {
    flex: 1,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.sm,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  sheetWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: Spacing.lg,
  },
  sheet: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    marginBottom: Spacing.md,
    gap: Spacing.lg,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  headRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tierPill: {
    backgroundColor: Colors.black,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
  },
  tierText: {
    fontFamily: Fonts.bold,
    fontSize: 13,
    color: Colors.white,
  },
  fare: {
    fontFamily: Fonts.extraBold,
    fontSize: 30,
    color: Colors.black,
  },
  legs: {
    gap: 0,
  },
  leg: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  timelineCol: {
    width: 18,
    alignItems: 'center',
  },
  connector: {
    width: 2,
    flex: 1,
    minHeight: 16,
    backgroundColor: Colors.inputBorder,
    marginVertical: 2,
  },
  legText: {
    flex: 1,
    paddingBottom: Spacing.md,
    gap: 1,
  },
  legHeadline: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  legAddress: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
  },
  paymentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  paymentText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.darkGray,
  },
  accept: {
    height: 54,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  acceptPressed: {
    opacity: 0.9,
  },
  acceptDisabled: {
    opacity: 0.7,
  },
  acceptText: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.white,
    letterSpacing: 0.3,
  },
  declineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: Spacing.xs,
  },
  declineText: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.danger,
  },
});
