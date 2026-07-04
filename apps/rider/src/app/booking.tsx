import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';

import { createRide, listRideTypes } from '@shedrives/api';
import { RoutePolyline } from '@shedrives/ui/components/map/route-polyline';
import { SosButton } from '@shedrives/ui/components/shared/sos-button';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { rideTypeImage } from '@/data/ride-type-images';
import { useLiveLocation } from '@/lib/use-live-location';
import {
  addScheduledRide,
  DEFAULT_DROPOFF_COORD,
  DEFAULT_PICKUP_COORD,
} from '@/data/scheduled-rides';
import {
  ScheduleTimeSheet,
  type SchedulePayload,
} from '@/components/schedule/schedule-time-sheet';
import { Dropdown } from '@shedrives/ui/components/shared/dropdown';
import { estimateFare, estimateTripMinutes, haversineKm } from '@/lib/fare';
import { getCurrentLocation, getRoute, reverseGeocode, type LatLng } from '@/lib/location';
import { isValidCoord, regionForCoords } from '@shedrives/ui/lib/map-geo';
import { useAnimatedPress } from '@shedrives/ui/hooks/use-animated-press';

// Raw ride tier from the backend (before we price it for the current trip).
type RawRideType = {
  id: string;
  name: string;
  description: string;
  perMinute: number;
  waitMins: number;
};

// Priced ride-tier view model shown in the UI.
type UiRideType = {
  id: string;
  name: string;
  description: string;
  perMinute: number;
  priceNgn: number;
  waitMins: number;
};

const PH_REGION = {
  latitude: 4.8156,
  longitude: 7.0498,
  latitudeDelta: 0.02,
  longitudeDelta: 0.02,
};

// ─────────────────────────────────────────────────────────────────────────────
// Rider booking flow (how real ride-hailing works):
//   1. 'confirm'   — rider confirms pickup + drop-off (drop-off was entered on
//                    the search screen before landing here).
//   2. 'ride'      — rider picks an available ride OFFER (SheGo, etc.) + payment.
//   3. 'order'     — rider reviews and RE-CONFIRMS the full order (route, ride,
//                    fare, payment) before anything is dispatched.
//   4. 'suggested' — the SYSTEM suggests/assigns a driver based on proximity,
//                    price, rating, etc. The rider does NOT choose the driver —
//                    a driver is matched to the rider (and, on the real backend,
//                    the driver is the one who accepts the rider). This screen
//                    just shows who was matched, then proceeds to tracking.
// NOTE: the old flow let the rider pick a driver from a list — that was wrong.
// Keep the driver as a SUGGESTION here; real assignment happens server-side.
// ─────────────────────────────────────────────────────────────────────────────
type Step = 'confirm' | 'ride' | 'order';

// The fare shown is the real, distance-based quote (per-minute rate × estimated
// trip minutes); until we have the route it's 0 and the UI shows a spinner. We
// never fall back to the ride_types base_price (client ask: a ride price must
// always reflect the trip, never a default/base figure).
function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`;
}

export default function BookingScreen() {
  const params = useLocalSearchParams<{
    destAddress?: string;
    destLat?: string;
    destLng?: string;
    scheduled?: string;
    windowLabel?: string;
    dayGroup?: string;
    scheduledFor?: string;
  }>();

  const destination = params.destAddress ?? 'Set destination';
  const isScheduled = params.scheduled === '1';
  const windowLabel = params.windowLabel;

  const dropoffCoord: LatLng | null =
    params.destLat && params.destLng
      ? { latitude: Number(params.destLat), longitude: Number(params.destLng) }
      : null;

  const [step, setStep] = useState<Step>('confirm');
  const [scheduling, setScheduling] = useState(false);
  // How the rider will pay the driver for THIS ride (SheDrives takes no money).
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'transfer'>('cash');
  // Tapped the calendar button on the order step → pick a date/time in place
  // (reusing the drop-off already entered, so the rider never re-types it).
  const [scheduleSheet, setScheduleSheet] = useState(false);
  // Road-following route from Google Directions; null until it loads (or if it
  // can't be fetched, in which case we fall back to a straight line).
  const [route, setRoute] = useState<LatLng[] | null>(null);
  const mapRef = useRef<MapView>(null);
  // Gate camera moves on the native map having laid out — moving it earlier can
  // crash react-native-maps on Android.
  const [mapReady, setMapReady] = useState(false);
  const { height: screenH } = useWindowDimensions();
  // The rider's live position — used to centre the map until we have a drop-off.
  const live = useLiveLocation();
  // Height of the FIRST sheet (the "Confirm your trip" step). We lock the map's
  // route framing to this single height so the map looks identical across every
  // booking step, rather than re-compressing as each step's sheet changes size.
  const [sheetHeight, setSheetHeight] = useState(0);

  // Raw ride tiers from the backend; priced below once we know the trip length.
  const [rideTypesRaw, setRideTypesRaw] = useState<RawRideType[]>([]);
  const [rideTypeId, setRideTypeId] = useState<string>('');

  // Pickup defaults to the rider's current location; editable via the modal.
  const [pickup, setPickup] = useState('Locating you…');
  const [pickupCoord, setPickupCoord] = useState<LatLng | null>(null);
  const [editingPickup, setEditingPickup] = useState(false);
  // True while we're resolving the rider's current location — the Continue
  // button stays disabled until we have a pickup so they can't advance with an
  // unresolved "Locating you…" pickup.
  const [locating, setLocating] = useState(true);

  useEffect(() => {
    listRideTypes()
      .then((rows) => {
        const mapped: RawRideType[] = rows.map((r) => ({
          id: r.id,
          name: r.name,
          description: r.description ?? '',
          perMinute: r.per_minute,
          waitMins: r.wait_mins ?? 0,
        }));
        setRideTypesRaw(mapped);
        setRideTypeId((cur) => cur || mapped[0]?.id || '');
      })
      .catch(() => {});

    getCurrentLocation()
      .then(async (coord) => {
        if (!coord) {
          setPickup('Set pickup location');
          return;
        }
        setPickupCoord(coord);
        const addr = await reverseGeocode(coord);
        setPickup(addr ?? 'Current location');
      })
      .catch(() => setPickup('Set pickup location'))
      .finally(() => setLocating(false));
  }, []);

  // Fetch the real, road-following route once both ends are known. Falls back
  // to a straight line (handled at render) if Directions can't return one.
  useEffect(() => {
    if (!pickupCoord || !dropoffCoord) {
      setRoute(null);
      return;
    }
    let active = true;
    getRoute(pickupCoord, dropoffCoord).then((pts) => {
      if (active) setRoute(pts);
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickupCoord?.latitude, pickupCoord?.longitude, dropoffCoord?.latitude, dropoffCoord?.longitude]);

  // Frame the map around the trip. Once we have both ends, COMPRESS the view to
  // fit the whole pickup → drop-off direction (biased above the bottom sheet) so
  // the route is always fully on screen instead of spreading off the edges. We
  // compute the Region ourselves and animate to it rather than calling the
  // native fitToCoordinates, which crashes on Android with degenerate points or
  // before the map has laid out. Before a drop-off is known, just centre on the
  // rider (nudged above the sheet).
  useEffect(() => {
    if (!mapReady) return;
    // Fraction of the screen the sheet covers, so the route frames above it.
    const sheetH = sheetHeight > 0 ? sheetHeight : Math.round(screenH * 0.5);
    const sheetFraction = Math.min(0.6, sheetH / screenH);

    if (pickupCoord && dropoffCoord) {
      const region = regionForCoords(route ?? [pickupCoord, dropoffCoord], {
        bottomInsetFraction: sheetFraction,
        paddingFactor: 1.4,
      });
      if (region) mapRef.current?.animateToRegion(region, 600);
      return;
    }
    const target = live ?? pickupCoord;
    if (!isValidCoord(target)) return;
    const region = regionForCoords([target], {
      minDelta: 0.012,
      bottomInsetFraction: sheetFraction,
    });
    if (region) mapRef.current?.animateToRegion(region, 500);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    mapReady,
    route,
    live?.latitude,
    live?.longitude,
    pickupCoord?.latitude,
    pickupCoord?.longitude,
    dropoffCoord?.latitude,
    dropoffCoord?.longitude,
    screenH,
    sheetHeight,
  ]);

  // Open the in-place date/time sheet (keeps the drop-off the rider already set).
  const openSchedule = () => setScheduleSheet(true);

  // Estimated trip length drives the fare. Null when we lack either coordinate.
  const tripMinutes = useMemo(
    () => (pickupCoord && dropoffCoord ? estimateTripMinutes(pickupCoord, dropoffCoord) : null),
    [pickupCoord, dropoffCoord],
  );

  // Price each tier at its per-minute rate × trip minutes. Until we can compute
  // the trip distance the price is 0 (shown as "Calculating…") — we never show
  // the base_price as a stand-in.
  const rideTypes: UiRideType[] = useMemo(
    () =>
      rideTypesRaw.map((t) => ({
        id: t.id,
        name: t.name,
        description: t.description,
        perMinute: t.perMinute,
        waitMins: t.waitMins,
        priceNgn: tripMinutes != null ? estimateFare(tripMinutes, t.perMinute) : 0,
      })),
    [rideTypesRaw, tripMinutes],
  );

  const selectedRideType = rideTypes.find((r) => r.id === rideTypeId);

  // Bolt-style map pin labels: the chosen tier's ETA to the pickup, and the
  // estimated arrival time at the drop-off (now + trip minutes).
  const pickupEta = selectedRideType?.waitMins ? `${selectedRideType.waitMins} min` : null;
  const dropoffEta = useMemo(() => {
    if (tripMinutes == null) return null;
    const at = new Date(Date.now() + tripMinutes * 60000);
    return `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`;
  }, [tripMinutes]);

  const handleContinue = () => setStep('ride');

  // Step back through the sheet stages; leave the screen from the first stage.
  const handleBack = () => {
    if (step === 'order') setStep('ride');
    else if (step === 'ride') setStep('confirm');
    else router.back();
  };

  const handleConfirmRide = async () => {
    if (!selectedRideType) return;
    if (isScheduled) {
      if (scheduling) return;
      setScheduling(true);
      try {
        const distanceKm =
          pickupCoord && dropoffCoord
            ? Math.round(haversineKm(pickupCoord, dropoffCoord) * 1.3 * 10) / 10
            : 8.0;
        await addScheduledRide({
          price: selectedRideType.priceNgn,
          windowLabel: windowLabel ?? 'Scheduled',
          dayGroup: params.dayGroup ?? 'Scheduled',
          scheduledFor: params.scheduledFor ?? null,
          rideType: selectedRideType.id,
          ratePerMin: selectedRideType.perMinute,
          distanceKm,
          durationMin: tripMinutes ?? selectedRideType.waitMins,
          pickup,
          dropoff: destination,
          driverName: '',
          pickupCoord: pickupCoord ?? DEFAULT_PICKUP_COORD,
          dropoffCoord: dropoffCoord ?? DEFAULT_DROPOFF_COORD,
        });
      } catch (e) {
        setScheduling(false);
        Alert.alert('Could not schedule ride', e instanceof Error ? e.message : 'Please try again.');
        return;
      }
      setScheduling(false);
      router.replace({
        pathname: '/schedule-success',
        params: {
          windowLabel: windowLabel ?? 'Scheduled',
          destination,
          fare: String(selectedRideType.priceNgn),
        },
      } as Href);
      return;
    }

    // Immediate ride: create the trip record (in_progress), then track it. The
    // ride id rides along so completion/cancellation can finalise it.
    if (scheduling) return;
    setScheduling(true);
    let rideId: string;
    try {
      const distanceKm =
        pickupCoord && dropoffCoord
          ? Math.round(haversineKm(pickupCoord, dropoffCoord) * 1.3 * 10) / 10
          : null;
      // Create an OPEN request (no driver). A real driver claims it from their
      // Requests tab; the tracking screen below resolves who accepted.
      const ride = await createRide({
        ride_type: selectedRideType.id,
        rate_per_min: selectedRideType.perMinute,
        pickup,
        dropoff: destination,
        pickup_lat: pickupCoord?.latitude ?? null,
        pickup_lng: pickupCoord?.longitude ?? null,
        dropoff_lat: dropoffCoord?.latitude ?? null,
        dropoff_lng: dropoffCoord?.longitude ?? null,
        fare: selectedRideType.priceNgn,
        distance_km: distanceKm,
        duration_min: tripMinutes,
        payment_method: paymentMethod,
      });
      rideId = ride.id;
    } catch (e) {
      setScheduling(false);
      Alert.alert('Could not start ride', e instanceof Error ? e.message : 'Please try again.');
      return;
    }
    setScheduling(false);
    router.replace({
      pathname: '/ride-tracking',
      params: {
        rideId,
        rideTypeId: selectedRideType.id,
        pickup,
        destination,
        fare: String(selectedRideType.priceNgn),
      },
    } as Href);
  };

  // Schedule THIS trip (same drop-off/ride type) for a later date/time chosen in
  // the sheet — no need to re-enter the destination.
  const handleScheduleContinue = async (payload: SchedulePayload) => {
    if (!selectedRideType || scheduling) return;
    setScheduleSheet(false);
    setScheduling(true);
    try {
      const distanceKm =
        pickupCoord && dropoffCoord
          ? Math.round(haversineKm(pickupCoord, dropoffCoord) * 1.3 * 10) / 10
          : 8.0;
      await addScheduledRide({
        price: selectedRideType.priceNgn,
        windowLabel: payload.windowLabel,
        dayGroup: payload.dayGroup,
        scheduledFor: payload.scheduledFor,
        rideType: selectedRideType.id,
        ratePerMin: selectedRideType.perMinute,
        distanceKm,
        durationMin: tripMinutes ?? selectedRideType.waitMins,
        pickup,
        dropoff: destination,
        driverName: '',
        pickupCoord: pickupCoord ?? DEFAULT_PICKUP_COORD,
        dropoffCoord: dropoffCoord ?? DEFAULT_DROPOFF_COORD,
      });
    } catch (e) {
      setScheduling(false);
      Alert.alert('Could not schedule ride', e instanceof Error ? e.message : 'Please try again.');
      return;
    }
    setScheduling(false);
    router.replace({
      pathname: '/schedule-success',
      params: {
        windowLabel: payload.windowLabel,
        destination,
        fare: String(selectedRideType.priceNgn),
      },
    } as Href);
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFillObject}
        initialRegion={PH_REGION}
        onMapReady={() => setMapReady(true)}>
        {pickupCoord && dropoffCoord ? (
          <>
            <RoutePolyline coordinates={route ?? [pickupCoord, dropoffCoord]} />
            <Marker coordinate={pickupCoord} anchor={{ x: 0.5, y: 1 }}>
              <RoutePin tone="pickup" label="Pickup" value={pickupEta} />
            </Marker>
            <Marker coordinate={dropoffCoord} anchor={{ x: 0.5, y: 1 }}>
              <RoutePin tone="dropoff" label="Drop-off" value={dropoffEta} />
            </Marker>
          </>
        ) : null}
      </MapView>

      <SafeAreaView edges={['top']} pointerEvents="box-none" style={styles.topOverlay}>
        <Pressable onPress={handleBack} hitSlop={10} style={styles.backButton}>
          <Ionicons name="chevron-back" size={22} color={Colors.black} />
        </Pressable>
        <SosButton />
      </SafeAreaView>

      <View style={styles.sheetWrap} pointerEvents="box-none">
        <View
          style={styles.sheet}
          onLayout={(e) => {
            // Only measure the first ('confirm') sheet; keep that height for the
            // rest so the map framing stays the same through the whole flow.
            if (step === 'confirm') setSheetHeight(e.nativeEvent.layout.height);
          }}>
          <View style={styles.handle} />
          {step === 'confirm' ? (
            <ConfirmStep
              pickup={pickup}
              destination={destination}
              scheduledWindow={isScheduled ? windowLabel : undefined}
              onEditPickup={() => setEditingPickup(true)}
              onContinue={handleContinue}
              locating={locating}
            />
          ) : step === 'ride' ? (
            <RideStep
              rideTypes={rideTypes}
              rideTypeId={rideTypeId}
              onChangeRideType={setRideTypeId}
              tripMinutes={tripMinutes}
              onContinue={() => setStep('order')}
            />
          ) : step === 'order' && selectedRideType ? (
            <OrderStep
              pickup={pickup}
              destination={destination}
              rideType={selectedRideType}
              paymentMethod={paymentMethod}
              onChangePaymentMethod={setPaymentMethod}
              onConfirm={handleConfirmRide}
              onSchedule={isScheduled ? undefined : openSchedule}
            />
          ) : (
            <View style={styles.loadingStep}>
              <ActivityIndicator color={Colors.primary} />
            </View>
          )}
        </View>
      </View>

      <PickupEditModal
        visible={editingPickup}
        current={pickup}
        onClose={() => setEditingPickup(false)}
        onUseCurrent={async () => {
          setEditingPickup(false);
          setPickup('Locating you…');
          setLocating(true);
          try {
            const coord = await getCurrentLocation();
            if (!coord) {
              setPickup('Set pickup location');
              return;
            }
            setPickupCoord(coord);
            const addr = await reverseGeocode(coord);
            setPickup(addr ?? 'Current location');
          } finally {
            setLocating(false);
          }
        }}
        onSave={(value) => {
          setPickup(value);
          setEditingPickup(false);
        }}
      />

      <ScheduleTimeSheet
        visible={scheduleSheet}
        destAddress={destination}
        onClose={() => setScheduleSheet(false)}
        onContinue={handleScheduleContinue}
      />
    </View>
  );
}

type ConfirmStepProps = {
  pickup: string;
  destination: string;
  scheduledWindow?: string;
  onEditPickup: () => void;
  onContinue: () => void;
  locating: boolean;
};

function ConfirmStep({
  pickup,
  destination,
  scheduledWindow,
  onEditPickup,
  onContinue,
  locating,
}: ConfirmStepProps) {
  return (
    <View style={styles.stepContent}>
      <View style={styles.titleBlock}>
        {scheduledWindow ? (
          <View style={styles.schedulePill}>
            <Ionicons name="calendar-outline" size={14} color={Colors.primary} />
            <Text style={styles.schedulePillText}>{scheduledWindow}</Text>
          </View>
        ) : null}
        <Text style={styles.title}>{scheduledWindow ? 'Confirm scheduled trip' : 'Confirm your trip'}</Text>
        <Text style={styles.subtitle}>Make sure the pickup and drop-off are correct.</Text>
      </View>

      <View style={styles.routeCard}>
        <View style={styles.routeLine}>
          <View style={styles.pickupDot}>
            <View style={styles.pickupDotInner} />
          </View>
          <View style={styles.connector} />
          <Ionicons name="location" size={18} color={Colors.primary} />
        </View>
        <View style={styles.routeText}>
          <View style={styles.routeBlock}>
            <View style={styles.pickupHeader}>
              <Text style={styles.routeLabel}>Pickup</Text>
              <Pressable onPress={onEditPickup} hitSlop={8}>
                <Text style={styles.changeLink}>Change</Text>
              </Pressable>
            </View>
            <Text style={styles.routeValue}>{pickup}</Text>
          </View>
          <View style={styles.routeBlock}>
            <Text style={styles.routeLabel}>Drop-off</Text>
            <Text style={styles.routeValue}>{destination}</Text>
          </View>
        </View>
      </View>

      <PrimaryButton
        label={locating ? 'Locating you…' : 'Continue'}
        onPress={onContinue}
        disabled={locating}
        loading={locating}
      />
    </View>
  );
}

type RideStepProps = {
  rideTypes: UiRideType[];
  rideTypeId: string;
  onChangeRideType: (id: string) => void;
  // Estimated trip duration in minutes, or null when we couldn't compute the
  // route (no pickup/drop-off coords) — in which case the fares are rough too.
  tripMinutes: number | null;
  onContinue: () => void;
};

function RideStep({ rideTypes, rideTypeId, onChangeRideType, tripMinutes, onContinue }: RideStepProps) {
  return (
    <View style={styles.stepContent}>
      <View style={styles.titleBlock}>
        <Text style={styles.title}>Choose a ride</Text>
        <Text style={styles.subtitle}>
          {tripMinutes == null
            ? 'Fares are estimates - set your pickup for an exact quote.'
            : `About ${tripMinutes} min trip · fares by distance and time.`}
        </Text>
      </View>

      <View style={styles.rideTypeList}>
        {rideTypes.map((type) => (
          <RideTypeRow
            key={type.id}
            type={type}
            selected={rideTypeId === type.id}
            onPress={() => onChangeRideType(type.id)}
          />
        ))}
      </View>

      <PayNote />

      <PrimaryButton label="Continue" onPress={onContinue} />
    </View>
  );
}

// SheDrives doesn't process payments — riders settle with the driver directly.
function PayNote() {
  return (
    <View style={styles.payNote}>
      <Ionicons name="cash-outline" size={18} color={Colors.primary} />
      <Text style={styles.payNoteText}>
        You pay your driver directly (cash or transfer) at the end of the trip.
      </Text>
    </View>
  );
}

function RideTypeRow({
  type,
  selected,
  onPress,
}: {
  type: UiRideType;
  selected: boolean;
  onPress: () => void;
}) {
  const press = useAnimatedPress(0.98);
  return (
    <Animated.View style={press.style}>
      <Pressable
        onPress={onPress}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        style={[styles.rideRow, selected && styles.rideRowSelected]}>
        <Image
          source={rideTypeImage(type.id)}
          style={styles.rideImage}
          contentFit="contain"
        />
        <View style={styles.rideInfo}>
          <Text style={[styles.rideName, selected && styles.rideNameSelected]}>{type.name}</Text>
          <Text style={styles.rideMeta}>{type.description}</Text>
        </View>
        {type.priceNgn > 0 ? (
          <Text style={[styles.ridePrice, selected && styles.ridePriceSelected]}>
            {formatNaira(type.priceNgn)}
          </Text>
        ) : (
          <ActivityIndicator size="small" color={Colors.primary} />
        )}
      </Pressable>
    </Animated.View>
  );
}

type OrderStepProps = {
  pickup: string;
  destination: string;
  rideType: UiRideType;
  paymentMethod: 'cash' | 'transfer';
  onChangePaymentMethod: (m: 'cash' | 'transfer') => void;
  onConfirm: () => void;
  // When provided (i.e. not already a scheduled booking), show a calendar button
  // beside Confirm so the rider can switch to scheduling this trip for later.
  onSchedule?: () => void;
};

// Step 3 — the rider re-confirms the whole order before a driver is matched.
function OrderStep({
  pickup,
  destination,
  rideType,
  paymentMethod,
  onChangePaymentMethod,
  onConfirm,
  onSchedule,
}: OrderStepProps) {
  return (
    <View style={styles.stepContent}>
      <View style={styles.titleBlock}>
        <Text style={styles.title}>Confirm your order</Text>
        <Text style={styles.subtitle}>Review everything before we match you with a driver.</Text>
      </View>

      <View style={styles.routeCard}>
        <View style={styles.routeLine}>
          <View style={styles.pickupDot}>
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
            <Text style={styles.routeValue}>{destination}</Text>
          </View>
        </View>
      </View>

      {/* Just the chosen ride + its fare - the fare is the ride's price, so a
          separate "estimated fare" total would only repeat it. */}
      <View style={styles.orderSummary}>
        <View style={styles.orderRow}>
          <View style={styles.orderRowLeft}>
            <Image source={rideTypeImage(rideType.id)} style={styles.orderImage} contentFit="contain" />
            <Text style={styles.orderLabel}>{rideType.name}</Text>
          </View>
          {rideType.priceNgn > 0 ? (
            <Text style={styles.orderTotalValue}>{formatNaira(rideType.priceNgn)}</Text>
          ) : (
            <ActivityIndicator size="small" color={Colors.primary} />
          )}
        </View>
      </View>

      {/* Rider picks how they'll pay the driver for this ride. Cash by default. */}
      <View style={styles.paySection}>
        <Text style={styles.payTitle}>How will you pay?</Text>
        <Dropdown
          value={paymentMethod === 'transfer' ? 'Transfer' : 'Cash'}
          options={['Cash', 'Transfer']}
          onChange={(label) => onChangePaymentMethod(label === 'Transfer' ? 'transfer' : 'cash')}
        />
        <Text style={styles.payHint}>
          You pay your driver directly at the end of the trip
          {paymentMethod === 'transfer' ? " via transfer." : '.'}
        </Text>
      </View>

      <View style={styles.ctaRow}>
        <View style={styles.ctaFlex}>
          <PrimaryButton label="Confirm order" onPress={onConfirm} />
        </View>
        {onSchedule ? (
          <Pressable onPress={onSchedule} hitSlop={6} style={styles.scheduleCta}>
            <Ionicons name="calendar-outline" size={22} color={Colors.white} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

// Lets the rider override the GPS-derived pickup with a typed address, or
// re-fetch their current location.
function PickupEditModal({
  visible,
  current,
  onClose,
  onUseCurrent,
  onSave,
}: {
  visible: boolean;
  current: string;
  onClose: () => void;
  onUseCurrent: () => void;
  onSave: (value: string) => void;
}) {
  const [text, setText] = useState(current);
  useEffect(() => {
    if (visible) setText(current);
  }, [visible, current]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.pickupModalAvoider}>
        <Pressable style={styles.pickupBackdrop} onPress={onClose}>
          <Pressable style={styles.pickupSheet} onPress={() => {}}>
            <View style={styles.handle} />
            <Text style={styles.pickupTitle}>Pickup location</Text>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Enter a pickup address"
              placeholderTextColor={Colors.mutedText}
              style={styles.pickupInput}
              multiline
            />
            <Pressable style={styles.useCurrentRow} onPress={onUseCurrent} hitSlop={6}>
              <Ionicons name="locate" size={18} color={Colors.primary} />
              <Text style={styles.useCurrentText}>Use my current location</Text>
            </Pressable>
            <PrimaryButton
              label="Save pickup"
              onPress={() => onSave(text.trim() || current)}
              disabled={text.trim().length < 3}
            />
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// Bolt-style labelled map pin: a coloured pill (with an optional ETA), a tail,
// and the location dot. The dot sits at the very bottom so the marker's anchor
// (y: 1) points it exactly at the coordinate.
function RoutePin({
  tone,
  label,
  value,
}: {
  tone: 'pickup' | 'dropoff';
  label: string;
  value: string | null;
}) {
  const isPickup = tone === 'pickup';
  return (
    <View style={styles.pinWrap}>
      <View style={[styles.pinPill, isPickup ? styles.pinPillPickup : styles.pinPillDropoff]}>
        <Text style={styles.pinLabel}>{label}</Text>
        {value ? <Text style={styles.pinValue}>{value}</Text> : null}
      </View>
      <View style={[styles.pinTail, isPickup ? styles.pinTailPickup : styles.pinTailDropoff]} />
      <View style={isPickup ? styles.pinDotPickup : styles.pinDotDropoff} />
    </View>
  );
}

const styles = StyleSheet.create({
  loadingStep: {
    paddingVertical: Spacing.xxxl,
    alignItems: 'center',
  },
  // Labelled route pin (pill + tail + dot).
  pinWrap: {
    alignItems: 'center',
  },
  pinPill: {
    minWidth: 54,
    alignItems: 'center',
    borderRadius: Radius.md,
    paddingHorizontal: 10,
    paddingVertical: 5,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  pinPillPickup: {
    backgroundColor: Colors.primary,
  },
  pinPillDropoff: {
    backgroundColor: Colors.black,
  },
  pinLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 10,
    color: Colors.white,
    opacity: 0.85,
  },
  pinValue: {
    fontFamily: Fonts.extraBold,
    fontSize: 13,
    color: Colors.white,
    marginTop: -1,
  },
  pinTail: {
    width: 0,
    height: 0,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderTopWidth: 6,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  pinTailPickup: {
    borderTopColor: Colors.primary,
  },
  pinTailDropoff: {
    borderTopColor: Colors.black,
  },
  pinDotPickup: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginTop: 1,
    backgroundColor: Colors.white,
    borderWidth: 3,
    borderColor: Colors.primary,
  },
  pinDotDropoff: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginTop: 1,
    backgroundColor: Colors.primary,
    borderWidth: 3,
    borderColor: Colors.white,
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  ctaFlex: {
    flex: 1,
  },
  scheduleCta: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
  },
  payNoteText: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.darkGray,
  },
  paySection: {
    gap: Spacing.sm,
  },
  payTitle: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
  },
  payHint: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 17,
    color: Colors.mutedText,
  },
  pickupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  changeLink: {
    fontFamily: Fonts.bold,
    fontSize: 13,
    marginBottom: 10,
    color: Colors.primary,
  },
  pickupModalAvoider: {
    flex: 1,
  },
  pickupBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  pickupSheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xxl,
    gap: Spacing.lg,
  },
  pickupTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 20,
    color: Colors.black,
  },
  pickupInput: {
    minHeight: 56,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.black,
    textAlignVertical: 'top',
  },
  useCurrentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  useCurrentText: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.primary,
  },
  root: {
    flex: 1,
    backgroundColor: Colors.lightGray,
  },
  topOverlay: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 3,
  },
  sheetWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  sheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xl,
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
    marginBottom: Spacing.md,
  },
  stepContent: {
    paddingHorizontal: Spacing.xl,
    gap: Spacing.lg,
  },
  titleBlock: {
    gap: 4,
  },
  schedulePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    marginBottom: 2,
  },
  schedulePillText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    color: Colors.primary,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 20,
    color: Colors.black,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
  },
  routeCard: {
    flexDirection: 'row',
    padding: Spacing.lg,
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.md,
    gap: Spacing.md,
  },
  routeLine: {
    alignItems: 'center',
    paddingTop: 2,
  },
  pickupDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickupDotInner: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.primary,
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
    fontSize: 12,
    color: Colors.black,
    lineHeight: 20,
  },
  rideTypeList: {
    gap: Spacing.sm,
  },
  rideRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: Colors.lightGray,
  },
  rideRowSelected: {
    backgroundColor: Colors.pillBackground,
    borderColor: Colors.primary,
  },
  rideImage: {
    width: 56,
    height: 40,
  },
  orderImage: {
    width: 32,
    height: 24,
  },
  rideInfo: {
    flex: 1,
    gap: 2,
  },
  rideName: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.black,
  },
  rideNameSelected: {
    fontFamily: Fonts.bold,
    color: Colors.primary,
  },
  rideMeta: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    color: Colors.mutedText,
  },
  ridePrice: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.black,
  },
  ridePriceSelected: {
    color: Colors.primary,
  },
  utilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.xs,
  },
  utilityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  utilityText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.black,
  },
  orderSummary: {
    padding: Spacing.lg,
    borderRadius: Radius.md,
    backgroundColor: Colors.lightGray,
  },
  orderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
  },
  orderRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flexShrink: 1,
  },
  orderLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
    flexShrink: 1,
  },
  orderMuted: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
  },
  orderTotalValue: {
    fontFamily: Fonts.extraBold,
    fontSize: 18,
    color: Colors.primary,
  },
});
