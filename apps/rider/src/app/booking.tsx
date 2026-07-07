import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import MapView from 'react-native-maps';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { createRide, listRideTypes } from '@shedrives/api';
import { EtaPin } from '@shedrives/ui/components/map/eta-pin';
import { MAP_PROVIDER } from '@shedrives/ui/components/map/map-provider';
import { RoutePin } from '@shedrives/ui/components/map/route-pin';
import { RoutePolyline } from '@shedrives/ui/components/map/route-polyline';
import { SosButton } from '@shedrives/ui/components/shared/sos-button';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { PickupEditSheet } from '@/components/booking/pickup-edit-sheet';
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
import { estimateFare, estimateTripMinutes, haversineKm } from '@/lib/fare';
import { getCurrentLocation, reverseGeocode, getRoute, type LatLng } from '@/lib/location';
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
// Rider booking flow (Bolt-style, two steps on one map screen):
//   1. 'ride'  — the route is framed on the map (labelled pickup/drop-off pins
//                with live ETAs) and the rider picks a tier + how she'll pay,
//                all in one sheet. Top bar shows pickup → destination.
//   2. 'order' — the map zooms into the pickup point (ETA pin) and a short
//                sheet re-confirms just the pickup address + price before the
//                request is dispatched. The pickup is editable here.
// The rider does NOT choose a driver — a driver accepts the open request.
// ─────────────────────────────────────────────────────────────────────────────
type Step = 'ride' | 'order';

// The fare shown is the real, distance-based quote (per-minute rate × estimated
// trip minutes); until we have the route it's 0 and the UI shows a spinner. We
// never fall back to the ride_types base_price (client ask: a ride price must
// always reflect the trip, never a default/base figure).
function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`;
}

// First segment of an address ("28 Kaduna Street, Port Harcourt" → "28 Kaduna
// Street") for the compact route bar at the top of the screen.
function shortAddress(addr: string): string {
  return addr.split(',')[0].trim() || addr;
}

export default function BookingScreen() {
  const params = useLocalSearchParams<{
    destLabel?: string;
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

  const dropoffCoord = useMemo<LatLng | null>(
    () =>
      params.destLat && params.destLng
        ? { latitude: Number(params.destLat), longitude: Number(params.destLng) }
        : null,
    [params.destLat, params.destLng],
  );

  const [step, setStep] = useState<Step>('ride');
  const [scheduling, setScheduling] = useState(false);
  // How the rider will pay the driver for THIS ride (SheDrives takes no money).
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'transfer'>('cash');
  // Tapped the calendar button → pick a date/time in place (reusing the
  // drop-off already entered, so the rider never re-types it).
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
  // Current sheet height, so the map frames its content in the visible band
  // above the sheet (the Bolt "compress to fit" look).
  const [sheetHeight, setSheetHeight] = useState(0);

  // Raw ride tiers from the backend; priced below once we know the trip length.
  const [rideTypesRaw, setRideTypesRaw] = useState<RawRideType[]>([]);
  const [rideTypeId, setRideTypeId] = useState<string>('');

  // Pickup defaults to the rider's current location; editable via the sheet.
  const [pickup, setPickup] = useState('Locating you…');
  const [pickupCoord, setPickupCoord] = useState<LatLng | null>(null);
  const [editingPickup, setEditingPickup] = useState(false);
  // True while we're resolving the rider's current location — the Select button
  // stays disabled until we have a pickup so she can't order from an unresolved
  // "Locating you…" pickup.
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

  // Frame the map for the current step. 'ride': COMPRESS the whole pickup →
  // drop-off route into the band above the sheet. 'order': zoom into the pickup
  // point (Bolt's confirm-order look). We compute the Region ourselves and
  // animate to it rather than calling the native fitToCoordinates, which
  // crashes on Android with degenerate points or before the map has laid out.
  useEffect(() => {
    if (!mapReady) return;
    // Fraction of the screen the sheet covers, so content frames above it.
    const sheetH = sheetHeight > 0 ? sheetHeight : Math.round(screenH * 0.5);
    const sheetFraction = Math.min(0.6, sheetH / screenH);

    if (step === 'order' && pickupCoord) {
      const region = regionForCoords([pickupCoord], {
        minDelta: 0.008,
        bottomInsetFraction: sheetFraction,
      });
      if (region) mapRef.current?.animateToRegion(region, 600);
      return;
    }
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
    step,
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
  // the trip distance the price is 0 (shown as a spinner) — we never show the
  // base_price as a stand-in.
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

  // Step back through the sheet stages; leave the screen from the first stage.
  const handleBack = () => {
    if (step === 'order') setStep('ride');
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

    // Immediate ride: create the trip record, then track it. The ride id rides
    // along so completion/cancellation can finalise it.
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

  const destShort = params.destLabel || shortAddress(destination);
  const pickupShort = locating ? 'Locating you…' : shortAddress(pickup);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <MapView
        ref={mapRef}
        provider={MAP_PROVIDER}
        style={StyleSheet.absoluteFillObject}
        initialRegion={PH_REGION}
        onMapReady={() => setMapReady(true)}>
        {step === 'order' && pickupCoord ? (
          // Confirm-order: just the pickup point, Bolt-style ETA pin.
          selectedRideType?.waitMins ? (
            <EtaPin coordinate={pickupCoord} minutes={selectedRideType.waitMins} />
          ) : (
            <RoutePin coordinate={pickupCoord} tone="pickup" label="Pickup here" />
          )
        ) : pickupCoord && dropoffCoord ? (
          <>
            <RoutePolyline coordinates={route ?? [pickupCoord, dropoffCoord]} />
            <RoutePin coordinate={pickupCoord} tone="pickup" label="Pickup" value={pickupEta} />
            <RoutePin coordinate={dropoffCoord} tone="dropoff" label="Drop-off" value={dropoffEta} />
          </>
        ) : null}
      </MapView>

      <SafeAreaView edges={['top']} pointerEvents="box-none" style={styles.topOverlay}>
        <Pressable onPress={handleBack} hitSlop={10} style={styles.backButton}>
          <Ionicons name={step === 'order' ? 'chevron-back' : 'close'} size={22} color={Colors.black} />
        </Pressable>
        {step === 'ride' ? (
          // Bolt-style route bar: pickup → destination. Tapping it goes back to
          // the search screen to change the destination.
          <Pressable onPress={() => router.push('/search')} style={styles.routeBar} hitSlop={4}>
            <Text style={styles.routeBarPickup} numberOfLines={1}>
              {pickupShort}
            </Text>
            <Ionicons name="arrow-forward" size={14} color={Colors.black} style={styles.routeBarArrow} />
            <Text style={styles.routeBarDest} numberOfLines={1}>
              {destShort}
            </Text>
          </Pressable>
        ) : (
          <View style={styles.routeBarSpacer} />
        )}
        <SosButton />
      </SafeAreaView>

      <View style={styles.sheetWrap} pointerEvents="box-none">
        <View
          style={styles.sheet}
          onLayout={(e) => setSheetHeight(e.nativeEvent.layout.height)}>
          <View style={styles.handle} />
          {step === 'ride' ? (
            rideTypes.length > 0 ? (
              <StepTransition key="ride">
                <RideStep
                  rideTypes={rideTypes}
                  rideTypeId={rideTypeId}
                  onChangeRideType={setRideTypeId}
                  scheduledWindow={isScheduled ? windowLabel : undefined}
                  paymentMethod={paymentMethod}
                  onChangePaymentMethod={setPaymentMethod}
                  locating={locating}
                  onSelect={() => setStep('order')}
                  onSchedule={isScheduled ? undefined : openSchedule}
                />
              </StepTransition>
            ) : (
              <View style={styles.loadingStep}>
                <ActivityIndicator color={Colors.primary} />
              </View>
            )
          ) : selectedRideType ? (
            <StepTransition key="order">
              <OrderStep
                pickup={pickup}
                rideType={selectedRideType}
                confirming={scheduling}
                onEditPickup={() => setEditingPickup(true)}
                onConfirm={handleConfirmRide}
              />
            </StepTransition>
          ) : (
            <View style={styles.loadingStep}>
              <ActivityIndicator color={Colors.primary} />
            </View>
          )}
        </View>
      </View>

      <PickupEditSheet
        visible={editingPickup}
        onClose={() => setEditingPickup(false)}
        onSelect={(address, coord) => {
          setPickup(address);
          if (coord) setPickupCoord(coord);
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

// Fades/slides a step's content in when it mounts, so switching between the
// tier sheet and the confirm-order sheet feels animated rather than a hard swap
// (the parent keys this by step).
function StepTransition({ children }: { children: React.ReactNode }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 240,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();
  }, [anim]);

  return (
    <Animated.View
      style={{
        opacity: anim,
        transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
      }}>
      {children}
    </Animated.View>
  );
}

type RideStepProps = {
  rideTypes: UiRideType[];
  rideTypeId: string;
  onChangeRideType: (id: string) => void;
  scheduledWindow?: string;
  paymentMethod: 'cash' | 'transfer';
  onChangePaymentMethod: (m: 'cash' | 'transfer') => void;
  // Still resolving the rider's GPS pickup — hold the CTA until we have one.
  locating: boolean;
  onSelect: () => void;
  // When provided (i.e. not already a scheduled booking), show a calendar
  // button beside Select so the rider can schedule this trip for later.
  onSchedule?: () => void;
};

// Step 1 — the Bolt-style tier sheet: pick a ride, pick how to pay, Select.
function RideStep({
  rideTypes,
  rideTypeId,
  onChangeRideType,
  scheduledWindow,
  paymentMethod,
  onChangePaymentMethod,
  locating,
  onSelect,
  onSchedule,
}: RideStepProps) {
  const selected = rideTypes.find((r) => r.id === rideTypeId);
  // Tag the tier that reaches the rider soonest (Bolt's "FASTER" chip).
  const fastestId = useMemo(() => {
    const withEta = rideTypes.filter((t) => t.waitMins > 0);
    if (withEta.length < 2) return null;
    const min = Math.min(...withEta.map((t) => t.waitMins));
    const fastest = withEta.filter((t) => t.waitMins === min);
    return fastest.length === 1 ? fastest[0].id : null;
  }, [rideTypes]);

  return (
    <View style={styles.stepContent}>
      {scheduledWindow ? (
        <View style={styles.schedulePill}>
          <Ionicons name="calendar-outline" size={14} color={Colors.primary} />
          <Text style={styles.schedulePillText}>{scheduledWindow}</Text>
        </View>
      ) : null}

      <View style={styles.rideTypeList}>
        {rideTypes.map((type) => (
          <RideTypeRow
            key={type.id}
            type={type}
            selected={rideTypeId === type.id}
            fastest={type.id === fastestId}
            onPress={() => onChangeRideType(type.id)}
          />
        ))}
      </View>

      <PaymentChip method={paymentMethod} onChange={onChangePaymentMethod} />

      <View style={styles.ctaRow}>
        <View style={styles.ctaFlex}>
          <PrimaryButton
            label={locating ? 'Locating you…' : `Select ${selected?.name ?? 'ride'}`}
            onPress={onSelect}
            disabled={locating || !selected}
            loading={locating}
          />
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

function RideTypeRow({
  type,
  selected,
  fastest,
  onPress,
}: {
  type: UiRideType;
  selected: boolean;
  fastest: boolean;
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
          <Text style={styles.rideMeta} numberOfLines={1}>
            {type.waitMins > 0 ? `${type.waitMins} min` : null}
            {type.waitMins > 0 && type.description ? ' · ' : null}
            {type.description}
          </Text>
          {fastest ? (
            <View style={styles.fasterBadge}>
              <Text style={styles.fasterText}>FASTER</Text>
            </View>
          ) : null}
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

// Compact Bolt-style payment selector ("Cash ⌄"). Opens a small bottom sheet —
// SheDrives takes no money, so this is just how the rider settles with the
// driver at the end of the trip.
function PaymentChip({
  method,
  onChange,
}: {
  method: 'cash' | 'transfer';
  onChange: (m: 'cash' | 'transfer') => void;
}) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const label = method === 'transfer' ? 'Transfer' : 'Cash';

  const pick = (m: 'cash' | 'transfer') => {
    onChange(m);
    setOpen(false);
  };

  return (
    <>
      <Pressable onPress={() => setOpen(true)} hitSlop={6} style={styles.paymentChip}>
        <View style={styles.paymentChipIcon}>
          <Ionicons
            name={method === 'transfer' ? 'swap-horizontal' : 'cash-outline'}
            size={15}
            color={Colors.black}
          />
        </View>
        <Text style={styles.paymentChipText}>{label}</Text>
        <Ionicons name="chevron-down" size={15} color={Colors.black} />
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.paymentBackdrop} onPress={() => setOpen(false)}>
          <Pressable
            style={[styles.paymentSheet, { paddingBottom: insets.bottom + Spacing.lg }]}
            onPress={() => {}}>
            <View style={styles.handle} />
            <Text style={styles.paymentTitle}>How will you pay your driver?</Text>
            {(
              [
                { id: 'cash', label: 'Cash', icon: 'cash-outline' },
                { id: 'transfer', label: 'Transfer', icon: 'swap-horizontal' },
              ] as const
            ).map((opt) => (
              <Pressable
                key={opt.id}
                onPress={() => pick(opt.id)}
                style={({ pressed }) => [styles.paymentOption, pressed && styles.paymentOptionPressed]}>
                <Ionicons name={opt.icon} size={20} color={Colors.black} />
                <Text style={styles.paymentOptionText}>{opt.label}</Text>
                {method === opt.id ? (
                  <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                ) : null}
              </Pressable>
            ))}
            <Text style={styles.paymentHint}>
              You pay your driver directly at the end of the trip.
            </Text>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

type OrderStepProps = {
  pickup: string;
  rideType: UiRideType;
  confirming: boolean;
  onEditPickup: () => void;
  onConfirm: () => void;
};

// Step 2 — Bolt's short confirm-order sheet: just the pickup address (editable)
// and the chosen ride + price above the Confirm button. The map behind zooms
// into the pickup point with the ETA pin.
function OrderStep({ pickup, rideType, confirming, onEditPickup, onConfirm }: OrderStepProps) {
  return (
    <View style={styles.stepContent}>
      <View style={styles.orderHeader}>
        <Text style={styles.orderAddress} numberOfLines={2}>
          {pickup}
        </Text>
        <Pressable onPress={onEditPickup} hitSlop={8} style={styles.orderSearchBtn}>
          <Ionicons name="search" size={20} color={Colors.black} />
        </Pressable>
      </View>

      <View style={styles.orderMetaRow}>
        <Text style={styles.orderTier}>{rideType.name}</Text>
        {rideType.priceNgn > 0 ? (
          <Text style={styles.orderPrice}>{formatNaira(rideType.priceNgn)}</Text>
        ) : (
          <ActivityIndicator size="small" color={Colors.primary} />
        )}
      </View>

      <PrimaryButton
        label="Confirm order"
        onPress={onConfirm}
        loading={confirming}
        disabled={confirming}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  loadingStep: {
    paddingVertical: Spacing.xxxl,
    alignItems: 'center',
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
  root: {
    flex: 1,
    backgroundColor: Colors.lightGray,
  },
  topOverlay: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 3,
  },
  routeBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    height: 40,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 3,
  },
  routeBarSpacer: {
    flex: 1,
  },
  routeBarPickup: {
    flexShrink: 1,
    fontFamily: Fonts.bold,
    fontSize: 13,
    color: Colors.primary,
  },
  routeBarArrow: {
    marginHorizontal: 6,
  },
  routeBarDest: {
    flexShrink: 1,
    fontFamily: Fonts.bold,
    fontSize: 13,
    color: Colors.black,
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
  schedulePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
  },
  schedulePillText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    color: Colors.primary,
  },
  rideTypeList: {
    gap: Spacing.xs,
  },
  rideRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  rideRowSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.pillBackground,
  },
  rideImage: {
    width: 60,
    height: 42,
  },
  rideInfo: {
    flex: 1,
    gap: 2,
  },
  rideName: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.black,
  },
  rideNameSelected: {
    color: Colors.black,
  },
  rideMeta: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
  },
  fasterBadge: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.sm,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginTop: 2,
  },
  fasterText: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    letterSpacing: 0.5,
    color: Colors.primary,
  },
  ridePrice: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.black,
  },
  ridePriceSelected: {
    fontFamily: Fonts.extraBold,
    color: Colors.primary,
  },
  paymentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.pill,
    paddingLeft: 6,
    paddingRight: Spacing.md,
    paddingVertical: 5,
  },
  paymentChipIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paymentChipText: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
  },
  paymentBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  paymentSheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.sm,
    gap: Spacing.xs,
  },
  paymentTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 18,
    color: Colors.black,
    marginBottom: Spacing.sm,
  },
  paymentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
  },
  paymentOptionPressed: {
    opacity: 0.6,
  },
  paymentOptionText: {
    flex: 1,
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.black,
  },
  paymentHint: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 17,
    color: Colors.mutedText,
    marginTop: Spacing.xs,
  },
  orderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  orderAddress: {
    flex: 1,
    fontFamily: Fonts.extraBold,
    fontSize: 20,
    lineHeight: 26,
    color: Colors.black,
  },
  orderSearchBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  orderTier: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.mutedText,
  },
  orderPrice: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.black,
  },
});
