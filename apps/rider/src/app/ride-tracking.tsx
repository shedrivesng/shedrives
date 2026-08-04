import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router, useFocusEffect, useLocalSearchParams, useNavigation, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  Share,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import MapView from 'react-native-maps';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { haversineKm } from '@/lib/fare';
import { getRoute, reverseGeocode, type LatLng } from '@/lib/location';
import { riderRideRedirect } from '@/lib/ride-routing';
import { useLiveLocation } from '@/lib/use-live-location';
import { PickupEditSheet } from '@/components/booking/pickup-edit-sheet';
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
  updateRidePickup,
  type Ride,
} from '@shedrives/api';
import { MAP_PROVIDER } from '@shedrives/ui/components/map/map-provider';
import { PulseMarker } from '@shedrives/ui/components/map/pulse-marker';
import { RoutePin } from '@shedrives/ui/components/map/route-pin';
import { RoutePolyline } from '@shedrives/ui/components/map/route-polyline';
import { VehicleMarker } from '@shedrives/ui/components/map/vehicle-marker';
import { CancelConfirmSheet } from '@shedrives/ui/components/shared/cancel-confirm-sheet';
import { DraggableSheet } from '@shedrives/ui/components/shared/draggable-sheet';
import { SearchingBar } from '@shedrives/ui/components/shared/searching-bar';
import { SosButton } from '@shedrives/ui/components/shared/sos-button';
import { formatDuration } from '@shedrives/ui/lib/format-duration';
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

// Within this distance of the pickup the title flips from "Pickup in X min"
// to "Your driver is here" — the car is effectively at the kerb.
const DRIVER_HERE_KM = 0.15;

// How long the "Driver found" completion beat shows before the ride sheet
// slides in.
const FOUND_BEAT_MS = 1600;

function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`;
}

// Rough driving minutes for the driver→pickup approach (straight-line scaled for
// roads at a typical city speed). It's an estimate, shown as "~N min".
function approachMinutes(distanceKm: number): number {
  return Math.max(1, Math.round((distanceKm * 1.3) / 26 * 60));
}

// Total length of an already-road-following polyline, in km.
function polylineKm(points: LatLng[]): number {
  let km = 0;
  for (let i = 1; i < points.length; i++) km += haversineKm(points[i - 1], points[i]);
  return km;
}

export default function RideTrackingScreen() {
  const params = useLocalSearchParams<{ rideId?: string; fare?: string }>();
  const rideId = params.rideId;
  const insets = useSafeAreaInsets();
  const { height: screenH } = useWindowDimensions();

  const [ride, setRide] = useState<Ride | null>(null);
  const [cancelVisible, setCancelVisible] = useState(false);
  const [editingPickup, setEditingPickup] = useState(false);
  // Short "Driver found" completion beat between searching and the ride sheet.
  const [justMatched, setJustMatched] = useState(false);
  const foundBeatTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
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

  // Point the car marker the way it's actually travelling: bearing between the
  // last two meaningfully-different positions.
  const [driverHeading, setDriverHeading] = useState(0);
  const prevDriverCoord = useRef<LatLng | null>(null);
  useEffect(() => {
    if (!driverCoord) return;
    const prev = prevDriverCoord.current;
    if (prev && metresBetween(prev, driverCoord) >= 12) {
      setDriverHeading(bearingBetween(prev, driverCoord));
    }
    prevDriverCoord.current = driverCoord;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [driverCoord?.latitude, driverCoord?.longitude]);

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
    // During the trip the rider is IN the driver's car, so the car's PUBLISHED
    // position is the authoritative "where we are now" — it always moves (it's
    // the same feed that drives the car marker), even when the rider's own GPS
    // is denied or, while testing, the rider device sits still while the driver
    // is driven remotely. That stationary-rider case is exactly why the pink
    // line used to never close up. Fall back to the rider's own GPS only if the
    // driver isn't publishing a position yet.
    const anchor = driverCoord ?? live;
    if (!anchor) return base;
    let nearest = 0;
    let best = Infinity;
    for (let i = 0; i < base.length; i++) {
      const d = haversineKm(anchor, base[i]);
      if (d < best) {
        best = d;
        nearest = i;
      }
    }
    return [anchor, ...base.slice(nearest)];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route, driverCoord?.latitude, driverCoord?.longitude, live?.latitude, live?.longitude, pickupLat, pickupLng, dropoffLat, dropoffLng]);

  // Live drop-off ETA while the trip runs, from the still-ahead part of the
  // road route at a typical city speed. Feeds the "Dropoff in X min" title.
  const dropoffEtaMin = useMemo(() => {
    if (!inProgress || !remaining || remaining.length < 2) return null;
    return Math.max(1, Math.round((polylineKm(remaining) / 26) * 60));
  }, [inProgress, remaining]);

  // While the trip runs, keep a human-readable address for where the rider IS
  // right now (the route card shows current location → drop-off, like Bolt).
  // Re-geocoded only after moving a meaningful distance so we don't hammer the
  // API every position ping.
  const [liveAddress, setLiveAddress] = useState<string | null>(null);
  const geocodedAt = useRef<LatLng | null>(null);
  useEffect(() => {
    if (!inProgress || !live) return;
    const last = geocodedAt.current;
    if (last && metresBetween(last, live) < 150) return;
    geocodedAt.current = live;
    let alive = true;
    reverseGeocode(live).then((addr) => {
      if (alive && addr) setLiveAddress(addr);
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inProgress, live?.latitude, live?.longitude]);

  // Keep a road-following line from the driver to the pickup (refetched only
  // after the car has actually moved a bit, so we don't hammer the Directions
  // API on every 6s position ping). Only drawn before the trip starts.
  useEffect(() => {
    if (!driverCoord || inProgress || !pickupCoord) return;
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

  const matched = !!ride?.driver_id;

  // Frame the map per phase. We compute a Region ourselves and animate to it
  // (rather than the native fitToCoordinates, which crashes on Android with
  // degenerate/near-identical points or before layout). Content is framed to
  // sit ABOVE the bottom sheet so it "compresses to fit" like Bolt:
  //  - searching:   zoomed into the pickup point ("Pickup here" pin)
  //  - matched:     the driver's car → pickup approach route
  //  - in progress: the still-ahead route to the drop-off
  useEffect(() => {
    if (!mapReady) return;
    const fit = (coords: (LatLng | null)[], minDelta?: number) => {
      const region = regionForCoords(coords, { bottomInsetFraction: 0.42, minDelta });
      if (region) mapRef.current?.animateToRegion(region, 650);
    };

    if (inProgress) {
      if (remaining && remaining.length > 0) {
        fit(remaining, 0.008);
      } else if (isValidCoord(live) && dropoffCoord) {
        fit([live, dropoffCoord], 0.008);
      }
      return;
    }
    if (matched && driverCoord && pickupCoord) {
      fit(approachRoute ?? [driverCoord, pickupCoord], 0.008);
      return;
    }
    if (!matched && pickupCoord) {
      fit([pickupCoord], 0.008);
      return;
    }
    if (pickupCoord && dropoffCoord) {
      fit(route ?? [pickupCoord, dropoffCoord]);
    } else if (pickupCoord) {
      fit([pickupCoord], 0.02);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, matched, inProgress, live?.latitude, live?.longitude, driverCoord?.latitude, driverCoord?.longitude, pickupLat, pickupLng, dropoffLat, dropoffLng, route, approachRoute, remaining]);

  // Resolve who accepted (realtime) and keep the rider pinned for the ride's
  // status. Realtime is primary; a slow timer is a safety net.
  useEffect(() => {
    if (!rideId) return;
    let active = true;

    const apply = (r: Ride) => {
      if (!active) return;
      // A driver just took the request → play the "Driver found" beat before
      // the ride sheet slides in.
      const wasSearching = statusRef.current === 'requested';
      statusRef.current = r.status;
      setRide(r);
      if (wasSearching && (r.status === 'accepted' || r.status === 'arrived')) {
        setJustMatched(true);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        if (foundBeatTimer.current) clearTimeout(foundBeatTimer.current);
        foundBeatTimer.current = setTimeout(() => setJustMatched(false), FOUND_BEAT_MS);
      }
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
      if (foundBeatTimer.current) clearTimeout(foundBeatTimer.current);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noDrivers, ride?.ride_type, ride?.duration_min]);

  const driverName = ride?.driver_name ?? '';
  const carModel = ride?.car_model ?? '';
  const carPlate = ride?.car_plate ?? '';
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

  // Move the pickup while the request is still open. The API refuses once a
  // driver has accepted (she's already navigating to the old point).
  const handlePickupSelect = async (address: string, coord: LatLng | null) => {
    if (!rideId) return;
    try {
      const updated = await updateRidePickup(rideId, {
        pickup: address,
        latitude: coord?.latitude ?? null,
        longitude: coord?.longitude ?? null,
      });
      if (updated) {
        statusRef.current = updated.status;
        setRide(updated);
      } else {
        Alert.alert(
          'Pickup locked',
          'A driver has already accepted this ride, so the pickup can no longer be changed.',
        );
      }
    } catch {
      Alert.alert('Could not update pickup', 'Please try again.');
    }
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

  // One sheet, three phases — only this line changes (the user's mental model
  // of the whole trip): approaching → at the kerb → riding.
  const driverHere = arrived || (distToPickupKm != null && distToPickupKm <= DRIVER_HERE_KM);
  const matchedTitle = inProgress
    ? dropoffEtaMin != null
      ? `Dropoff in ${formatDuration(dropoffEtaMin)}`
      : 'Heading to your drop-off'
    : driverHere
      ? 'Your driver is here'
      : etaMin != null
        ? `Pickup in ${formatDuration(etaMin)}`
        : 'Arriving shortly';

  // Snap stops for the ride sheet: a peek (title + driver + notes) that leaves
  // the map — and the approaching car — front and centre, a mid stop, and a
  // near-full stop (route + payment + more).
  const peek = 305;
  const full = Math.round(screenH * 0.82);
  const mid = Math.round((peek + full) / 2);

  const showFindingSheet = !matched || justMatched;

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <MapView
        ref={mapRef}
        provider={MAP_PROVIDER}
        style={StyleSheet.absoluteFillObject}
        initialRegion={PH_REGION}
        onMapReady={() => setMapReady(true)}>
        {/* Approach leg: the car coming to get her (pre-trip). */}
        {matched && !inProgress && driverCoord && pickupCoord ? (
          <RoutePolyline coordinates={approachRoute ?? [driverCoord, pickupCoord]} />
        ) : null}
        {/* Trip leg: what's still ahead on the way to the drop-off. */}
        {inProgress && remaining ? <RoutePolyline coordinates={remaining} /> : null}

        {/* Searching: the pickup point is the story — and it's still editable. */}
        {!matched && pickupCoord ? (
          <RoutePin
            coordinate={pickupCoord}
            variant="pickupEdit"
            onPress={() => {
              if (statusRef.current === 'requested') setEditingPickup(true);
            }}
          />
        ) : null}
        {matched && !inProgress && pickupCoord ? (
          <RoutePin coordinate={pickupCoord} variant="pickup" />
        ) : null}
        {inProgress && dropoffCoord ? (
          <RoutePin coordinate={dropoffCoord} variant="dropoff" />
        ) : null}

        {/* The driver's car, pointed the way it's travelling. */}
        {matched && driverCoord ? (
          <VehicleMarker
            coordinate={driverCoord}
            heading={driverHeading}
            status={inProgress ? 'car' : 'dot'}
            size={inProgress ? 56 : 20}
            carSource={require("@/assets/images/birdseye-car.png")}
          />
        ) : null}
        {inProgress && !driverCoord && live ? <PulseMarker coordinate={live} /> : null}
      </MapView>

      <SafeAreaView edges={['top']} pointerEvents="box-none" style={styles.topOverlay}>
        <View style={styles.sosWrap}>
          <SosButton variant="static" />
        </View>
      </SafeAreaView>

      {showFindingSheet ? (
        // Searching / just-found — a simple fixed sheet (nothing to drag to yet).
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
                <Text style={styles.findingTitle}>
                  {justMatched ? 'Driver found' : 'Finding your driver'}
                </Text>
                <Text style={styles.findingBody}>
                  {justMatched
                    ? `${driverName ? `${driverName} is` : 'Your driver is'} getting ready to come to you.`
                    : 'Waiting for a nearby verified driver to confirm your order.'}
                </Text>
                <SearchingBar fill={justMatched} />

                {!justMatched ? (
                  <View style={styles.findingActions}>
                    <FindingAction
                      icon="location-outline"
                      label="Edit pickup"
                      onPress={() => setEditingPickup(true)}
                    />
                    <FindingAction
                      icon="close-outline"
                      label="Cancel ride"
                      onPress={() => setCancelVisible(true)}
                    />
                  </View>
                ) : null}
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
                    {carPlate ? (
                      <View style={styles.platePill}>
                        <Text style={styles.plateText}>{carPlate.toUpperCase()}</Text>
                      </View>
                    ) : null}
                    {carModel ? <Text style={styles.carModel}>{carModel}</Text> : null}
                    <Text style={styles.driverName}>{driverName || 'Verified driver'}</Text>
                  </View>
                  <Pressable onPress={callDriver} disabled={!ride?.driver_phone} style={styles.callCircle}>
                    <Ionicons name="call" size={18} color={Colors.white} />
                  </Pressable>
                </View>

                <View style={styles.notesRow}>
                  <Ionicons name="chatbubble-ellipses-outline" size={18} color={Colors.mutedText} />
                  <TextInput
                    value={notes}
                    onChangeText={setNotes}
                    placeholder={inProgress ? 'Any notes for your driver?' : 'Any pickup notes?'}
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
              </View>
            }>
            {/* Route — while riding, the top row tracks where the rider IS. */}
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
                  <Text style={styles.routeLabel}>
                    {inProgress ? 'Current location' : 'Pickup'}
                  </Text>
                  <Text style={styles.routeValue}>
                    {inProgress ? (liveAddress ?? pickup) : pickup}
                  </Text>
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
              {inProgress ? (
                <MoreRow icon="chatbubble-outline" label="Contact driver" onPress={openChat} />
              ) : null}
              <MoreRow
                  icon="close-circle-outline"
                  label="Cancel ride"
                  onPress={() => setCancelVisible(true)}
                  danger
                />
            </View>
          </DraggableSheet>
        </View>
      )}

      <PickupEditSheet
        visible={editingPickup}
        onClose={() => setEditingPickup(false)}
        onSelect={handlePickupSelect}
      />

      <CancelConfirmSheet
        visible={cancelVisible}
        onClose={() => setCancelVisible(false)}
        onConfirm={confirmCancel}
      />
    </View>
  );
}

// A round action button with a label under it — the Bolt-style quick actions
// while we look for a driver (edit pickup / cancel).
function FindingAction({
  icon,
  label,
  onPress,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.findingAction, pressed && styles.morePressed]}>
      <View style={styles.findingActionCircle}>
        <Ionicons name={icon} size={22} color={Colors.black} />
      </View>
      <Text style={styles.findingActionLabel}>{label}</Text>
    </Pressable>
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
  pickupDotInner: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: Colors.primary,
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
    color: Colors.black,
  },
  findingBody: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.mutedText,
  },
  findingActions: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    marginTop: Spacing.sm,
  },
  findingAction: {
    alignItems: 'center',
    gap: Spacing.sm,
    minWidth: 96,
  },
  findingActionCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.lightGray,
    alignItems: 'center',
    justifyContent: 'center',
  },
  findingActionLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.black,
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
    marginBottom: 6,
  },
  driverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  avatar: {
    width: 62,
    height: 62,
    borderRadius: Radius.pill,
    backgroundColor: Colors.pillBackground,
    borderWidth: 2,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  avatarImage: {
    width: 56,
    height: 56,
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
    gap: 3,
  },
  platePill: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.lightGray,
    borderWidth: 1,
    borderColor: Colors.inactiveDot,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
  },
  plateText: {
    fontFamily: Fonts.extraBold,
    fontSize: 14,
    letterSpacing: 1,
    color: Colors.black,
  },
  carModel: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.black,
  },
  driverName: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.mutedText,
  },
  callCircle: {
    width: 54,
    height: 54,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginTop: 8,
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
