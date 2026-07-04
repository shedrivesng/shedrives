import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router, useFocusEffect, useLocalSearchParams, useNavigation, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Linking,
  Pressable,
  Share,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { haversineKm } from '@/lib/fare';
import { getRoute, type LatLng } from '@/lib/location';
import { riderRideRedirect } from '@/lib/ride-routing';
import { useLiveLocation } from '@/lib/use-live-location';
import {
  cancelRide,
  createRide,
  estimateFare,
  getRide,
  listRideTypes,
  listTiersWithDrivers,
  supabase,
  uniqueTopic,
  updatePickupNotes,
  type Ride,
} from '@shedrives/api';
import { PulseMarker } from '@shedrives/ui/components/map/pulse-marker';
import { RoutePolyline } from '@shedrives/ui/components/map/route-polyline';
import { CancelConfirmSheet } from '@shedrives/ui/components/shared/cancel-confirm-sheet';
import { DraggableSheet } from '@shedrives/ui/components/shared/draggable-sheet';
import { SearchingBar } from '@shedrives/ui/components/shared/searching-bar';
import { VehicleMarker } from '@shedrives/ui/components/map/vehicle-marker';
import { SosButton } from '@shedrives/ui/components/shared/sos-button';
import { bearingBetween, isValidCoord, metresBetween, regionForCoords } from '@shedrives/ui/lib/map-geo';
import { Colors, Fonts, Radius, Shadows, Spacing } from '@shedrives/ui/constants/theme';

const PH_REGION = {
  latitude: 4.8156,
  longitude: 7.0498,
  latitudeDelta: 0.03,
  longitudeDelta: 0.03,
};

// Safety re-fetch interval, in case a realtime event is ever missed.
const SAFETY_MS = 20000;

// How long we look for a driver before giving up. If no one accepts in this
// window we cancel the open request and tell the rider to try again.
const FIND_TIMEOUT_MS = 60000; // 1 minute

function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`;
}

// Rough driving minutes for the driver→pickup approach (straight-line scaled for
// roads at a typical city speed). It's an estimate, shown as "~N min".
function approachMinutes(distanceKm: number): number {
  return Math.max(1, Math.round((distanceKm * 1.3) / 26 * 60));
}

export default function RideTrackingScreen() {
  const params = useLocalSearchParams<{ rideId?: string; fare?: string }>();
  const rideId = params.rideId;
  const insets = useSafeAreaInsets();
  const { height: screenH } = useWindowDimensions();

  const [ride, setRide] = useState<Ride | null>(null);
  const [cancelVisible, setCancelVisible] = useState(false);
  // Set when no driver accepts within the search window — we cancel the open
  // request and show a "no drivers" state instead of spinning forever. The ref
  // lets the realtime/cancel handlers skip the auto-redirect once we've decided.
  const [noDrivers, setNoDrivers] = useState(false);
  const noDriversRef = useRef(false);
  const [retrying, setRetrying] = useState(false);
  // When no driver takes the ride (tier-locked), offer switching to a tier that
  // currently has drivers, priced for this same trip.
  const [switchTiers, setSwitchTiers] = useState<
    { id: string; name: string; ratePerMin: number; fare: number }[]
  >([]);
  const [currentTierName, setCurrentTierName] = useState('');
  const navigation = useNavigation();
  const statusRef = useRef<Ride['status'] | null>(null);
  // Only the focused copy of this screen issues redirects (a backgrounded copy
  // left in the stack must not yank the rider away from where they actually are).
  const focusedRef = useRef(true);
  useFocusEffect(
    useCallback(() => {
      focusedRef.current = true;
      return () => {
        focusedRef.current = false;
      };
    }, []),
  );
  const [route, setRoute] = useState<LatLng[] | null>(null);
  // Road-following line from the driver's live position to the pickup, so the
  // approach leg follows streets instead of cutting a straight diagonal across
  // the map. Refetched only when the car has moved a meaningful distance.
  const [approachRoute, setApproachRoute] = useState<LatLng[] | null>(null);
  const approachFrom = useRef<LatLng | null>(null);
  const mapRef = useRef<MapView>(null);
  // Only move the camera once the native map has laid out — calling the camera
  // APIs before that can crash react-native-maps on Android.
  const [mapReady, setMapReady] = useState(false);
  const live = useLiveLocation();
  // Heading (compass degrees) of the driver's car, derived from its movement so
  // the birdseye marker points the way it's actually driving.
  const [driverHeading, setDriverHeading] = useState(0);
  const lastDriverPos = useRef<LatLng | null>(null);

  // Rider's note to the driver. Seeded once from the ride row so live ride
  // updates (e.g. the driver's moving position) never clobber what they're
  // typing. The rider taps "Send" to push it — we track the last-sent value so
  // the button only lights up when there's something new to send.
  const [notes, setNotes] = useState('');
  const [sentNotes, setSentNotes] = useState('');
  const [justSent, setJustSent] = useState(false);
  const notesSeeded = useRef(false);
  const sentFlashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const inProgress = ride?.status === 'in_progress';
  const arrived = ride?.status === 'arrived';

  const pickupLat = ride?.pickup_lat ?? null;
  const pickupLng = ride?.pickup_lng ?? null;
  const dropoffLat = ride?.dropoff_lat ?? null;
  const dropoffLng = ride?.dropoff_lng ?? null;
  const pickupCoord: LatLng | null =
    pickupLat != null && pickupLng != null ? { latitude: pickupLat, longitude: pickupLng } : null;
  const dropoffCoord: LatLng | null =
    dropoffLat != null && dropoffLng != null ? { latitude: dropoffLat, longitude: dropoffLng } : null;

  // Live driver position (published by the driver app onto the ride row).
  const driverCoord: LatLng | null =
    ride?.driver_lat != null && ride?.driver_lng != null
      ? { latitude: ride.driver_lat, longitude: ride.driver_lng }
      : null;

  // Live distance / ETA of the driver to the pickup (pre-trip).
  const distToPickupKm =
    driverCoord && pickupCoord ? haversineKm(driverCoord, pickupCoord) : null;
  const etaMin = distToPickupKm != null ? approachMinutes(distToPickupKm) : null;

  // Fetch the real road-following route once (pickup → drop-off) for the trip.
  useEffect(() => {
    if (pickupLat == null || pickupLng == null || dropoffLat == null || dropoffLng == null) return;
    let active = true;
    getRoute(
      { latitude: pickupLat, longitude: pickupLng },
      { latitude: dropoffLat, longitude: dropoffLng },
    ).then((pts) => {
      if (active && pts) setRoute(pts);
    });
    return () => {
      active = false;
    };
  }, [pickupLat, pickupLng, dropoffLat, dropoffLng]);

  // In-progress: trim the trip route to the part still ahead of the rider so the
  // pink line "closes up" as they move toward the drop-off.
  const remaining = useMemo<LatLng[] | null>(() => {
    const base =
      route ??
      (pickupCoord && dropoffCoord ? [pickupCoord, dropoffCoord] : null);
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
  }, [route, live?.latitude, live?.longitude, pickupLat, pickupLng, dropoffLat, dropoffLng]);

  // Point the car marker the way it's driving, and keep a road-following line
  // from the car to the pickup (refetched only after the car has actually moved
  // a bit, so we don't hammer the Directions API on every 6s position ping).
  useEffect(() => {
    if (!driverCoord || inProgress) return;
    const prev = lastDriverPos.current;
    if (prev && metresBetween(prev, driverCoord) >= 12) {
      setDriverHeading(bearingBetween(prev, driverCoord));
    }
    lastDriverPos.current = driverCoord;

    if (!pickupCoord) return;
    const from = approachFrom.current;
    if (from && metresBetween(from, driverCoord) < 150) return;
    approachFrom.current = driverCoord;
    let alive = true;
    getRoute(driverCoord, pickupCoord).then((pts) => {
      if (alive && pts) setApproachRoute(pts);
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [driverCoord?.latitude, driverCoord?.longitude, pickupLat, pickupLng, inProgress]);

  // Frame the map. We compute a Region ourselves and animate to it (rather than
  // the native fitToCoordinates, which crashes on Android with degenerate/near-
  // identical points or before layout). The route is framed to sit ABOVE the
  // bottom sheet so the whole trip "compresses to fit" like Bolt does.
  useEffect(() => {
    if (!mapReady) return;
    const fit = (coords: (LatLng | null)[], minDelta?: number) => {
      const region = regionForCoords(coords, { bottomInsetFraction: 0.42, minDelta });
      if (region) mapRef.current?.animateToRegion(region, 650);
    };

    if (inProgress) {
      // Follow the rider toward the drop-off at street level.
      if (isValidCoord(live)) {
        mapRef.current?.animateToRegion(
          { ...live, latitudeDelta: 0.01, longitudeDelta: 0.01 },
          650,
        );
      }
      return;
    }
    if (driverCoord && pickupCoord) {
      fit(approachRoute ?? [driverCoord, pickupCoord], 0.008);
    } else if (pickupCoord && dropoffCoord) {
      // No driver yet (finding) — frame the whole pickup → drop-off route.
      fit(route ?? [pickupCoord, dropoffCoord]);
    } else if (pickupCoord) {
      fit([pickupCoord], 0.02);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, inProgress, live?.latitude, live?.longitude, driverCoord?.latitude, driverCoord?.longitude, pickupLat, pickupLng, dropoffLat, dropoffLng, route, approachRoute]);

  // Resolve who accepted (realtime) and keep the rider pinned for the ride's
  // status. Realtime is primary; a slow timer is a safety net.
  useEffect(() => {
    if (!rideId) return;
    let active = true;

    const apply = (r: Ride) => {
      if (!active) return;
      statusRef.current = r.status;
      setRide(r);
      if (!notesSeeded.current) {
        notesSeeded.current = true;
        if (r.pickup_notes) {
          setNotes(r.pickup_notes);
          setSentNotes(r.pickup_notes);
        }
      }
      const redirect = riderRideRedirect(r, 'tracking');
      // Once we've given up on finding a driver, the cancel we issue flips the
      // ride to 'cancelled' — don't let that bounce the rider to home; we want
      // them to see the "no drivers" message and choose to try again.
      if (redirect && focusedRef.current && !noDriversRef.current) router.replace(redirect);
    };

    getRide(rideId)
      .then((r) => r && apply(r))
      .catch(() => {});

    // Unique topic per subscription so a second ride-tracking instance (e.g.
    // chat replaced back to tracking while the old one is still torn down at the
    // status transition) can't collide on a shared `ride-<id>` topic.
    const channel = supabase
      .channel(uniqueTopic(`ride-${rideId}`))
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'rides', filter: `id=eq.${rideId}` },
        (payload) => apply(payload.new as Ride),
      )
      .subscribe();

    const safety = setInterval(() => {
      getRide(rideId)
        .then((r) => r && apply(r))
        .catch(() => {});
    }, SAFETY_MS);

    return () => {
      active = false;
      clearInterval(safety);
      supabase.removeChannel(channel);
    };
  }, [rideId, params.fare]);

  // Give up looking after FIND_TIMEOUT_MS with no driver: cancel the open request
  // (so it never reaches a driver later) and show the "no drivers" state. The
  // timer only runs while the ride is still 'requested'; it clears the moment a
  // driver accepts (status changes → effect re-runs → cleanup).
  useEffect(() => {
    if (ride?.status !== 'requested') return;
    const t = setTimeout(() => {
      if (statusRef.current === 'requested' && rideId) {
        noDriversRef.current = true;
        setNoDrivers(true);
        cancelRide(rideId).catch(() => {});
      }
    }, FIND_TIMEOUT_MS);
    return () => clearTimeout(t);
  }, [ride?.status, rideId]);

  // Once we've given up, load which OTHER tiers currently have drivers (tier-lock
  // means only the chosen tier's drivers ever saw this request) so we can offer a
  // switch. Priced for this same trip via the shared fare maths.
  useEffect(() => {
    if (!noDrivers || !ride) return;
    let active = true;
    Promise.all([listRideTypes(), listTiersWithDrivers()])
      .then(([types, withDrivers]) => {
        if (!active) return;
        setCurrentTierName(types.find((t) => t.id === ride.ride_type)?.name ?? '');
        const mins = ride.duration_min ?? 0;
        setSwitchTiers(
          types
            .filter((t) => t.id !== ride.ride_type && withDrivers.includes(t.id))
            .map((t) => ({
              id: t.id,
              name: t.name,
              ratePerMin: t.per_minute,
              fare: mins > 0 ? estimateFare(mins, t.per_minute) : (t.base_price ?? 0),
            })),
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [noDrivers, ride?.ride_type, ride?.duration_min]);

  const matched = !!ride?.driver_id;
  const driverName = ride?.driver_name ?? '';
  const carModel = ride?.car_model ?? '';
  const pickup = ride?.pickup ?? 'your pickup';
  const dropoff = ride?.dropoff ?? 'your destination';
  const initial = driverName.trim().charAt(0).toUpperCase() || 'D';
  const driverAvatar = ride?.driver_avatar_url ?? null;
  const paymentMethod = ride?.payment_method ?? 'cash';
  const fare = ride?.fare ?? (params.fare ? Number(params.fare) : 0);

  // The note is local until the rider taps Send (or the keyboard's send key);
  // we only persist on an explicit send and flash a "Sent" confirmation.
  const trimmedNotes = notes.trim();
  const notesUnsent = trimmedNotes.length > 0 && trimmedNotes !== sentNotes;
  const showSent = justSent && trimmedNotes.length > 0 && trimmedNotes === sentNotes;

  const sendNotes = useCallback(() => {
    const text = notes.trim();
    if (!rideId || text.length === 0 || text === sentNotes) return;
    updatePickupNotes(rideId, text).catch(() => {});
    setSentNotes(text);
    setJustSent(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (sentFlashTimer.current) clearTimeout(sentFlashTimer.current);
    sentFlashTimer.current = setTimeout(() => setJustSent(false), 2000);
  }, [notes, rideId, sentNotes]);

  const openChat = () => {
    if (rideId) router.push({ pathname: '/chat/[id]', params: { id: rideId } });
  };

  const callDriver = () => {
    if (ride?.driver_phone) Linking.openURL(`tel:${ride.driver_phone}`);
  };

  // Share the ride WITH a map pin (mirrors the SOS alert): the rider's live
  // location if we have a fix, otherwise a directions link to the drop-off, so
  // whoever they share with can actually see where they are / where they're going.
  const shareTrip = () => {
    const mapLink = live
      ? `https://www.google.com/maps?q=${live.latitude},${live.longitude}`
      : dropoffCoord
        ? `https://www.google.com/maps/dir/?api=1&destination=${dropoffCoord.latitude},${dropoffCoord.longitude}`
        : null;
    const parts = [
      `I'm on a SheDrives ride${driverName ? ` with ${driverName}` : ''}${carModel ? ` (${carModel})` : ''}.`,
      `Heading to ${dropoff}.`,
      mapLink ? `Track my location: ${mapLink}` : null,
      'Track me on the SheDrives app.',
    ].filter(Boolean);
    Share.share({ message: parts.join(' ') });
  };

  const confirmCancel = () => {
    setCancelVisible(false);
    router.push({ pathname: '/cancel-ride', params: { rideId } } as Href);
  };

  // After no driver was found: re-issue the request from this ride's details and
  // drop back into the finding state, instead of sending the rider all the way
  // home to re-enter pickup/drop-off/tier. An optional override re-issues with a
  // DIFFERENT tier (the "switch ride type" path) at its own rate/fare.
  const reissue = async (override?: { rideType: string; ratePerMin: number | null; fare: number }) => {
    if (retrying) return;
    if (!ride) {
      router.replace('/(tabs)/home');
      return;
    }
    setRetrying(true);
    try {
      const fresh = await createRide({
        ride_type: override?.rideType ?? ride.ride_type,
        rate_per_min: override?.ratePerMin ?? ride.rate_per_min,
        pickup: ride.pickup,
        dropoff: ride.dropoff,
        pickup_lat: ride.pickup_lat,
        pickup_lng: ride.pickup_lng,
        dropoff_lat: ride.dropoff_lat,
        dropoff_lng: ride.dropoff_lng,
        fare: override?.fare ?? ride.fare,
        distance_km: ride.distance_km,
        duration_min: ride.duration_min,
        payment_method: ride.payment_method,
      });
      // Clear the "no drivers" UI and point this screen at the fresh request.
      noDriversRef.current = false;
      statusRef.current = null;
      setNoDrivers(false);
      setRide(null);
      router.replace({
        pathname: '/ride-tracking',
        params: { rideId: fresh.id, fare: String(fresh.fare ?? ride.fare) },
      } as Href);
    } catch {
      router.replace('/(tabs)/home');
    } finally {
      setRetrying(false);
    }
  };
  const retrySearch = () => reissue();

  // If the rider leaves while we're still finding a driver, cancel the open
  // request so it never reaches a driver.
  useEffect(() => {
    const unsub = navigation.addListener('beforeRemove', () => {
      if (statusRef.current === 'requested' && rideId) {
        cancelRide(rideId).catch(() => {});
      }
    });
    return unsub;
  }, [navigation, rideId]);

  // Title shown at the top of the sheet for the matched (pre-trip) states.
  const matchedTitle = inProgress
    ? 'Trip in progress'
    : arrived
      ? 'Your driver has arrived'
      : etaMin != null
        ? `Pickup in ${etaMin} min${etaMin > 1 ? 's' : ''}`
        : 'Arriving shortly';

  // Snap stops for the ride sheet: a peek (driver + notes), a mid stop, and a
  // near-full stop (locations + payment + more).
  const peek = 250;
  const full = Math.round(screenH * 0.82);
  const mid = Math.round((peek + full) / 2);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFillObject}
        initialRegion={PH_REGION}
        onMapReady={() => setMapReady(true)}>
        {!inProgress && pickupCoord && dropoffCoord ? (
          <RoutePolyline coordinates={route ?? [pickupCoord, dropoffCoord]} />
        ) : null}
        {inProgress && remaining ? <RoutePolyline coordinates={remaining} /> : null}
        {!inProgress && driverCoord && pickupCoord ? (
          <RoutePolyline coordinates={approachRoute ?? [driverCoord, pickupCoord]} width={4} />
        ) : null}
        {pickupCoord && !inProgress ? (
          <Marker coordinate={pickupCoord} anchor={{ x: 0.5, y: 0.5 }}>
            <View style={styles.pickupDot}>
              <View style={styles.pickupDotInner} />
            </View>
          </Marker>
        ) : null}
        {dropoffCoord ? (
          <Marker coordinate={dropoffCoord} anchor={{ x: 0.5, y: 0.5 }}>
            <View style={styles.routeDot} />
          </Marker>
        ) : null}
        {driverCoord && !inProgress ? (
          <VehicleMarker
            coordinate={driverCoord}
            heading={driverHeading}
            source={require('@/assets/images/birdseye-car.png')}
          />
        ) : null}
        {live && inProgress ? <PulseMarker coordinate={live} /> : null}
      </MapView>

      <SafeAreaView edges={['top']} pointerEvents="box-none" style={styles.topOverlay}>
        <View style={styles.sosWrap}>
          <SosButton variant="static" />
        </View>
      </SafeAreaView>

      {!matched ? (
        // Finding-driver state — a simple fixed sheet (nothing to drag to yet).
        <View style={styles.sheetWrap} pointerEvents="box-none">
          <View style={[styles.findingSheet, { paddingBottom: insets.bottom + Spacing.lg }]}>
            <View style={styles.handle} />
            {noDrivers ? (
              <>
                <View style={styles.findingBlock}>
                  <Text style={styles.findingTitle}>
                    {currentTierName ? `No ${currentTierName} drivers` : 'No drivers available'}
                  </Text>
                </View>
                <Text style={styles.findingBody}>
                  {switchTiers.length > 0
                    ? `We couldn't reach a${currentTierName ? ` ${currentTierName}` : ''} driver right now. Try again, or switch to a ride type that has drivers available.`
                    : "We couldn't find a driver near you right now. Please try again in a moment."}
                </Text>

                {switchTiers.length > 0 ? (
                  <View style={styles.switchList}>
                    {switchTiers.map((t) => (
                      <Pressable
                        key={t.id}
                        onPress={() => reissue({ rideType: t.id, ratePerMin: t.ratePerMin, fare: t.fare })}
                        disabled={retrying}
                        style={({ pressed }) => [styles.switchRow, pressed && styles.morePressed]}>
                        <Ionicons name="swap-horizontal" size={18} color={Colors.primary} />
                        <Text style={styles.switchName}>Switch to {t.name}</Text>
                        {t.fare > 0 ? <Text style={styles.switchFare}>{formatNaira(t.fare)}</Text> : null}
                      </Pressable>
                    ))}
                  </View>
                ) : null}

                <Pressable
                  onPress={retrySearch}
                  disabled={retrying}
                  style={({ pressed }) => [styles.retryBtn, pressed && styles.retryPressed]}>
                  <Text style={styles.retryText}>{retrying ? 'Searching…' : 'Try again'}</Text>
                </Pressable>
                <Pressable
                  onPress={() => router.replace('/(tabs)/home')}
                  disabled={retrying}
                  hitSlop={10}
                  style={styles.cancelBtn}>
                  <Text style={[styles.cancelText, { color: Colors.mutedText }]}>Back to home</Text>
                </Pressable>
              </>
            ) : (
              <>
                <View style={styles.findingBlock}>
                  <Text style={styles.findingTitle}>Finding your driver</Text>
                </View>
                <SearchingBar />
                <Text style={styles.findingBody}>
                  Connecting you with a nearby verified driver. This usually takes a moment.
                </Text>
                <Pressable onPress={() => setCancelVisible(true)} hitSlop={10} style={styles.cancelBtn}>
                  <Text style={styles.cancelText}>Cancel ride</Text>
                </Pressable>
              </>
            )}
          </View>
        </View>
      ) : (
        <View style={styles.sheetWrap} pointerEvents="box-none">
          <DraggableSheet
            snapPoints={[peek, mid, full]}
            header={
              <View style={styles.peek}>
                <Text style={styles.peekTitle}>{matchedTitle}</Text>

                {inProgress ? (
                  <View style={styles.progressRow}>
                    <View style={styles.liveDot} />
                    <Text style={styles.progressText}>On your way to {dropoff}</Text>
                  </View>
                ) : (
                  <View style={styles.driverRow}>
                    <View style={styles.avatar}>
                      {driverAvatar ? (
                        <Image source={{ uri: driverAvatar }} style={styles.avatarImage} contentFit="cover" />
                      ) : (
                        <Text style={styles.avatarInitial}>{initial}</Text>
                      )}
                      <View style={styles.avatarBadge}>
                        <Ionicons name="checkmark" size={10} color={Colors.white} />
                      </View>
                    </View>
                    <View style={styles.driverInfo}>
                      <Text style={styles.driverName}>{driverName}</Text>
                      <Text style={styles.verifiedText}>
                        Verified driver
                        {distToPickupKm != null ? ` · ${distToPickupKm.toFixed(1)} km away` : ''}
                      </Text>
                      {carModel ? <Text style={styles.carModel}>{carModel}</Text> : null}
                    </View>
                    <Pressable onPress={callDriver} disabled={!ride?.driver_phone} style={styles.callCircle}>
                      <Ionicons name="call" size={18} color={Colors.white} />
                    </Pressable>
                  </View>
                )}

                {!inProgress ? (
                  <View style={styles.notesRow}>
                    <Ionicons name="chatbubble-ellipses-outline" size={18} color={Colors.mutedText} />
                    <TextInput
                      value={notes}
                      onChangeText={setNotes}
                      placeholder="Any pickup notes?"
                      placeholderTextColor={Colors.mutedText}
                      style={styles.notesInput}
                      returnKeyType="send"
                      onSubmitEditing={sendNotes}
                    />
                    <Pressable
                      onPress={sendNotes}
                      disabled={!notesUnsent && !showSent}
                      hitSlop={6}
                      style={[
                        styles.notesSendBtn,
                        showSent
                          ? styles.notesSendBtnSent
                          : !notesUnsent && styles.notesSendBtnIdle,
                      ]}>
                      {showSent ? (
                        <>
                          <Ionicons name="checkmark" size={14} color={Colors.white} />
                          <Text style={styles.notesSendText}>Sent</Text>
                        </>
                      ) : (
                        <Text style={styles.notesSendText}>Send</Text>
                      )}
                    </Pressable>
                  </View>
                ) : null}
              </View>
            }>
            {/* Location info */}
            <View style={styles.routeCard}>
              <View style={styles.routeLine}>
                <View style={styles.pickupDotSmall}>
                  <View style={styles.pickupDotInner} />
                </View>
                <View style={styles.connector} />
                <Ionicons name="location" size={18} color={Colors.primary} />
              </View>
              <View style={styles.routeText}>
                <View style={styles.routeBlock}>
                  <Text style={styles.routeLabel}>Pickup</Text>
                  <Text style={styles.routeValue}>{pickup}</Text>
                </View>
                <View style={styles.routeBlock}>
                  <Text style={styles.routeLabel}>Drop-off</Text>
                  <Text style={styles.routeValue}>{dropoff}</Text>
                </View>
              </View>
            </View>

            {/* Payment method - read-only (chosen at booking) */}
            <View style={styles.paymentCard}>
              <View style={styles.paymentLeft}>
                {/* <View style={styles.paymentIcon}>
                  <Ionicons
                    name={paymentMethod === 'transfer' ? 'card-outline' : 'cash-outline'}
                    size={18}
                    color={Colors.primary}
                  />
                </View> */}
                <View>
                  <Text style={styles.paymentLabel}>Payment method</Text>
                  <Text style={styles.paymentValue}>
                    {paymentMethod === 'transfer' ? 'Bank transfer' : 'Cash'}
                  </Text>
                </View>
              </View>
              {fare > 0 ? <Text style={styles.paymentFare}>{formatNaira(fare)}</Text> : null}
            </View>

            {/* More */}
            <View style={styles.moreSection}>
              <Text style={styles.moreTitle}>More</Text>
              <MoreRow icon="share-outline" label="Share ride details" onPress={shareTrip} />
              <MoreRow icon="chatbubble-outline" label="Contact driver" onPress={openChat} />
              {!inProgress ? (
                <MoreRow
                  icon="close-circle-outline"
                  label="Cancel ride"
                  onPress={() => setCancelVisible(true)}
                  danger
                />
              ) : null}
            </View>
          </DraggableSheet>
        </View>
      )}

      <CancelConfirmSheet
        visible={cancelVisible}
        onClose={() => setCancelVisible(false)}
        onConfirm={confirmCancel}
      />
    </View>
  );
}

function MoreRow({
  icon,
  label,
  onPress,
  danger,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
  danger?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.moreRow, pressed && styles.morePressed]}>
      <Ionicons name={icon} size={20} color={danger ? Colors.danger : Colors.black} />
      <Text style={[styles.moreLabel, danger && styles.moreLabelDanger]}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={Colors.mutedText} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.lightGray,
  },
  topOverlay: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
  },
  sosWrap: {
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
  // Drop-off marker (pink dot, white ring).
  routeDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.primary,
    borderWidth: 3,
    borderColor: Colors.white,
  },
  // Pickup marker (ringed dot).
  pickupDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.white,
    borderWidth: 3,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickupDotInner: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: Colors.primary,
  },
  carPin: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.white,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 5,
  },
  sheetWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },

  // Finding-driver fixed sheet
  findingSheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingTop: Spacing.sm,
    paddingHorizontal: Spacing.xl,
    gap: Spacing.md,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: -4 },
    shadowRadius: 12,
    elevation: 8,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.inactiveDot,
    alignSelf: 'center',
    marginBottom: Spacing.sm,
  },
  findingBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  findingTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 22,
    color: Colors.primary,
  },
  findingBody: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.mutedText,
  },

  // Sheet peek (header)
  peek: {
    gap: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  peekTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 24,
    color: Colors.black,
    marginBottom: 10,
  },
  driverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  avatar: {
    width: 65,
    height: 65,
    borderRadius: Radius.pill,
    backgroundColor: Colors.pillBackground,
    borderWidth: 2,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  avatarImage: {
    width: 60,
    height: 60,
    borderRadius: Radius.pill,
  },
  avatarInitial: {
    fontFamily: Fonts.extraBold,
    fontSize: 20,
    color: Colors.primary,
  },
  avatarBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.primary,
    borderWidth: 2,
    borderColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverInfo: {
    flex: 1,
    gap: 5,
  },
  driverName: {
    fontFamily: Fonts.extraBold,
    fontSize: 20,
    color: Colors.black,
  },
  verifiedText: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.mutedText,
  },
  carModel: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.primary,
  },
  callCircle: {
    width: 60,
    height: 60,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  liveDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: Colors.success,
  },
  progressText: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.mutedText,
  },
  notesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginTop: 15,
  },
  notesInput: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.black,
    paddingVertical: 2,
  },
  notesSendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
  },
  notesSendBtnIdle: {
    backgroundColor: Colors.inactiveDot,
  },
  notesSendBtnSent: {
    backgroundColor: Colors.success,
  },
  notesSendText: {
    fontFamily: Fonts.bold,
    fontSize: 13,
    color: Colors.white,
  },

  // Location card
  routeCard: {
    flexDirection: 'row',
    padding: Spacing.lg,
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.md,
    gap: Spacing.md,
    marginTop: 5,
  },
  routeLine: {
    alignItems: 'center',
    paddingTop: 2,
  },
  pickupDotSmall: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  connector: {
    width: 2,
    flex: 1,
    backgroundColor: Colors.inputBorder,
    marginVertical: 6,
  },
  routeText: {
    flex: 1,
    gap: Spacing.lg,
  },
  routeBlock: {
    gap: 2,
  },
  routeLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
    color: Colors.primary,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  routeValue: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.black,
    lineHeight: 20,
  },

  // Payment card
  paymentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.lg,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    ...Shadows.card,
    backgroundColor: Colors.white,
    marginTop: 10,
  },
  paymentLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  paymentIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paymentLabel: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.mutedText,
  },
  paymentValue: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  paymentFare: {
    fontFamily: Fonts.extraBold,
    fontSize: 18,
    color: Colors.primary,
  },

  // More section
  moreSection: {
    marginTop: 20,
    gap: 15,
  },
  moreTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 18,
    color: Colors.black,
    marginBottom: Spacing.xs,
  },
  moreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.lightGray,
  },
  morePressed: {
    opacity: 0.6,
  },
  moreLabel: {
    flex: 1,
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.black,
  },
  moreLabelDanger: {
    color: Colors.danger,
  },
  cancelBtn: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  cancelText: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.danger,
  },
  switchList: {
    gap: Spacing.sm,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    backgroundColor: Colors.white,
  },
  switchName: {
    flex: 1,
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  switchFare: {
    fontFamily: Fonts.extraBold,
    fontSize: 15,
    color: Colors.primary,
  },
  retryBtn: {
    height: 52,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.xs,
  },
  retryPressed: {
    opacity: 0.9,
  },
  retryText: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.white,
  },
});
