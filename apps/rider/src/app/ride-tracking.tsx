import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useFocusEffect, useLocalSearchParams, useNavigation, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { cancelRide, getRide, supabase, type Ride } from '@shedrives/api';
import { PulseMarker } from '@shedrives/ui/components/map/pulse-marker';
import { SosButton } from '@shedrives/ui/components/shared/sos-button';
import { Colors, Fonts, Radius, Shadows, Spacing } from '@shedrives/ui/constants/theme';
import { haversineKm } from '@/lib/fare';
import { getRoute, type LatLng } from '@/lib/location';
import { riderRideRedirect } from '@/lib/ride-routing';
import { useLiveLocation } from '@/lib/use-live-location';

const PH_REGION = {
  latitude: 4.8156,
  longitude: 7.0498,
  latitudeDelta: 0.03,
  longitudeDelta: 0.03,
};

// Safety re-fetch interval, in case a realtime event is ever missed.
const SAFETY_MS = 20000;

// mm:ss clock for the live trip timer.
function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function RideTrackingScreen() {
  const params = useLocalSearchParams<{ rideId?: string; fare?: string }>();
  const rideId = params.rideId;
  const insets = useSafeAreaInsets();

  const [ride, setRide] = useState<Ride | null>(null);
  const [cancelVisible, setCancelVisible] = useState(false);
  const navigation = useNavigation();
  // Latest ride status, read synchronously by the abandon-cancel listener below.
  const statusRef = useRef<Ride['status'] | null>(null);
  // Whether this screen is the one currently on top. A ride screen left mounted
  // in the stack (e.g. the rider pushed the cancel-ride survey over it, then
  // navigated elsewhere) must NOT issue redirects — otherwise its safety poll /
  // realtime sub would yank the rider back to home "after some seconds" wherever
  // they are once the ride hits a terminal status. Only redirect while focused.
  const focusedRef = useRef(true);
  useFocusEffect(
    useCallback(() => {
      focusedRef.current = true;
      return () => {
        focusedRef.current = false;
      };
    }, []),
  );
  const [now, setNow] = useState(Date.now());
  const [route, setRoute] = useState<LatLng[] | null>(null);
  const mapRef = useRef<MapView>(null);
  const live = useLiveLocation();

  const inProgress = ride?.status === 'in_progress';

  // Pickup / drop-off coords carried on the ride row (set at booking time).
  const pickupLat = ride?.pickup_lat ?? null;
  const pickupLng = ride?.pickup_lng ?? null;
  const dropoffLat = ride?.dropoff_lat ?? null;
  const dropoffLng = ride?.dropoff_lng ?? null;
  const dropoffCoord: LatLng | null =
    dropoffLat != null && dropoffLng != null
      ? { latitude: dropoffLat, longitude: dropoffLng }
      : null;

  // Fetch the real road-following route once (pickup → drop-off). We then trim
  // the already-travelled part below so the line "closes up" as the rider moves.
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

  // Remaining path to draw: the full route (or a straight fallback) trimmed to
  // start from the point nearest the rider, prefixed with their live position —
  // so as they drive, the pink line shrinks toward the drop-off.
  const remaining = useMemo<LatLng[] | null>(() => {
    const base =
      route ??
      (pickupLat != null && pickupLng != null && dropoffCoord
        ? [{ latitude: pickupLat, longitude: pickupLng }, dropoffCoord]
        : null);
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

  // While the trip is running, tick once a second so the rider sees a live
  // elapsed timer. The fare is intentionally NOT shown during the trip (client
  // ask) — it appears only on the ride summary at the end.
  useEffect(() => {
    if (!inProgress) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [inProgress]);

  const startedMs = ride?.started_at ? Date.parse(ride.started_at) : null;
  const elapsedSec = startedMs ? Math.max(0, Math.floor((now - startedMs) / 1000)) : 0;

  // Keep the map centered (zoomed in) on the rider as they move.
  useEffect(() => {
    if (!live) return;
    mapRef.current?.animateToRegion(
      { ...live, latitudeDelta: 0.008, longitudeDelta: 0.008 },
      700,
    );
  }, [live?.latitude, live?.longitude]);

  // Resolve who accepted (in real time) and auto-advance when the driver ends
  // or cancels the trip. Realtime is primary; a slow timer is a safety net.
  useEffect(() => {
    if (!rideId) return;
    let active = true;

    const apply = (r: Ride) => {
      if (!active) return;
      statusRef.current = r.status;
      setRide(r);
      // Keep the rider pinned to the right screen for the ride's status: once a
      // driver confirms they go to chat, once the trip starts they're on this
      // map, and on completion/cancel they're routed out. Tracking covers the
      // 'requested' (finding) and 'in_progress' states, so we only redirect away.
      // Guarded by focus so a backgrounded copy of this screen (left in the
      // stack) can't navigate the rider away from wherever they actually are.
      const redirect = riderRideRedirect(r, 'tracking');
      if (redirect && focusedRef.current) router.replace(redirect);
    };

    getRide(rideId)
      .then((r) => r && apply(r))
      .catch(() => {});

    const channel = supabase
      .channel(`ride-${rideId}`)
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

  const matched = !!ride?.driver_id;
  const driverName = ride?.driver_name ?? '';
  const firstName = driverName.split(' ')[0] || 'your driver';
  const carModel = ride?.car_model ?? '';
  const dropoff = ride?.dropoff ?? 'your destination';
  const initial = driverName.trim().charAt(0).toUpperCase() || 'D';
  const driverAvatar = ride?.driver_avatar_url ?? null;

  const openChat = () => {
    if (rideId) router.push({ pathname: '/chat/[id]', params: { id: rideId } });
  };

  const shareTrip = () =>
    Share.share({
      message:
        `I'm on a SheDrives ride with ${driverName}${carModel ? ` (${carModel})` : ''}. ` +
        `Track me on the SheDrives app.`,
    });

  const openSafety = () => router.push('/profile/support' as Href);

  const confirmCancel = () => {
    setCancelVisible(false);
    router.push({ pathname: '/cancel-ride', params: { rideId } } as Href);
  };

  // If the rider leaves this screen while we're still finding a driver (no one
  // has accepted yet), cancel the open request so it never reaches a driver —
  // an abandoned booking shouldn't sit in the drivers' Requests tab. The
  // status-driven redirects (accepted→chat, completed→summary, cancelled→home)
  // all fire at non-'requested' statuses, so they won't trip this.
  useEffect(() => {
    const unsub = navigation.addListener('beforeRemove', () => {
      if (statusRef.current === 'requested' && rideId) {
        cancelRide(rideId).catch(() => {});
      }
    });
    return unsub;
  }, [navigation, rideId]);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <MapView ref={mapRef} style={StyleSheet.absoluteFillObject} initialRegion={PH_REGION}>
        {remaining ? (
          <Polyline
            coordinates={remaining}
            strokeColor={Colors.primary}
            strokeWidth={5}
            lineCap="round"
            lineJoin="round"
          />
        ) : null}
        {dropoffCoord ? (
          <Marker coordinate={dropoffCoord} anchor={{ x: 0.5, y: 0.5 }}>
            <View style={styles.routeDot} />
          </Marker>
        ) : null}
        {live ? <PulseMarker coordinate={live} /> : null}
      </MapView>

      <SafeAreaView edges={['top']} pointerEvents="box-none" style={styles.topOverlay}>
        {inProgress ? (
          <Pressable onPress={shareTrip} hitSlop={8} style={styles.circleBtn}>
            <Ionicons name="share-outline" size={20} color={Colors.black} />
          </Pressable>
        ) : null}
        <View style={styles.sosWrap}>
          <SosButton variant="static" />
        </View>
      </SafeAreaView>

      <View style={styles.sheetWrap} pointerEvents="box-none">
        <View style={[styles.sheet, { paddingBottom: insets.bottom + Spacing.lg }]}>
          <View style={styles.handle} />

          <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
            {!matched ? (
              // Finding-driver state
              <>
                <View style={styles.findingBlock}>
                  <ActivityIndicator size="small" color={Colors.primary} />
                  <Text style={styles.arrivalTitle}>Finding your driver</Text>
                </View>
                <Text style={styles.arrivalBody}>
                  Connecting you with a nearby verified driver. This usually takes a moment.
                </Text>
              </>
            ) : inProgress ? (
              // Trip-in-progress state — map + live status only, no fare (client
              // ask: the running fare is hidden during the trip; the rider sees
              // the final fare on the summary). No End button (only the driver
              // ends the trip); message/call stay reachable.
              <>
                <View style={styles.arrivalBlock}>
                  <View style={styles.progressTitleRow}>
                    <View style={styles.liveDot} />
                    <Text style={styles.arrivalTitle}>Trip in progress</Text>
                  </View>
                  <Text style={styles.arrivalBody}>On your way to {dropoff}</Text>
                </View>

                <View style={styles.fareCard}>
                  <View style={styles.fareItem}>
                    <Text style={styles.fareLabel}>Elapsed</Text>
                    <Text style={styles.fareValue}>{formatClock(elapsedSec)}</Text>
                  </View>
                </View>
              </>
            ) : (
              <>
                <View style={styles.arrivalBlock}>
                  <Text style={styles.arrivalTitle}>Driver on the way</Text>
                  <Text style={styles.arrivalBody}>{firstName} is heading to your pickup point</Text>
                </View>

                <View style={styles.driverCard}>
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
                    <Text style={styles.verifiedText}>Verified driver</Text>
                    {carModel ? <Text style={styles.carModel}>{carModel}</Text> : null}
                  </View>
                </View>

                <View style={styles.contactRow}>
                  <Pressable
                    onPress={openChat}
                    style={({ pressed }) => [styles.contactBtn, pressed && styles.pressed]}>
                    <Ionicons name="chatbubble-outline" size={18} color={Colors.black} />
                    <Text style={styles.contactBtnLabel}>Message {firstName}</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => ride?.driver_phone && Linking.openURL(`tel:${ride.driver_phone}`)}
                    disabled={!ride?.driver_phone}
                    style={({ pressed }) => [
                      styles.callBtn,
                      pressed && styles.pressed,
                      !ride?.driver_phone && styles.pressed,
                    ]}>
                    <Ionicons name="call" size={18} color={Colors.white} />
                    <Text style={styles.callBtnLabel}>Call {firstName}</Text>
                  </Pressable>
                </View>

                <View style={styles.secondaryRow}>
                  <Pressable onPress={shareTrip} hitSlop={6} style={styles.secondaryItem}>
                    <Ionicons name="share-outline" size={18} color={Colors.mutedText} />
                    <Text style={styles.secondaryText}>Share Trip Details</Text>
                  </Pressable>
                  <Pressable onPress={openSafety} hitSlop={6} style={styles.secondaryItem}>
                    <Ionicons name="shield-outline" size={18} color={Colors.mutedText} />
                    <Text style={styles.secondaryText}>Safety Center</Text>
                  </Pressable>
                </View>
              </>
            )}

            {!inProgress ? (
              <Pressable onPress={() => setCancelVisible(true)} hitSlop={10} style={styles.cancelBtn}>
                <Text style={styles.cancelText}>Cancel ride</Text>
              </Pressable>
            ) : null}
          </ScrollView>
        </View>
      </View>

      <Modal
        visible={cancelVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCancelVisible(false)}>
        <Pressable style={styles.backdrop} onPress={() => setCancelVisible(false)}>
          <Pressable style={styles.modal} onPress={() => {}}>
            <Text style={styles.modalTitle}>Cancel this ride?</Text>
            <Text style={styles.modalBody}>
              {matched
                ? `${firstName} is already on the way. Cancelling now may affect your rating and could incur a fee.`
                : 'Are you sure you want to cancel this request?'}
            </Text>
            <View style={styles.modalActions}>
              <Pressable style={styles.modalKeepBtn} onPress={() => setCancelVisible(false)}>
                <Text style={styles.modalKeepText}>No, keep ride</Text>
              </Pressable>
              <Pressable style={styles.modalCancelBtn} onPress={confirmCancel}>
                <Text style={styles.modalCancelText}>Yes, cancel</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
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
  circleBtn: {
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
  // White circle behind the (static) SOS button so it stays legible over the map.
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
  // Pink dot with a white ring at the drop-off end of the route line.
  routeDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.primary,
    borderWidth: 3,
    borderColor: Colors.white,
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
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: -4 },
    shadowRadius: 12,
    elevation: 8,
    maxHeight: '100%',
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.inactiveDot,
    alignSelf: 'center',
    marginBottom: Spacing.md,
  },
  scroll: {
    paddingHorizontal: Spacing.xl,
    gap: Spacing.lg,
  },
  findingBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  arrivalBlock: {
    gap: 4,
  },
  progressTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  liveDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: Colors.success,
  },
  fareCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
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
  fareDivider: {
    width: 1,
    height: 36,
    backgroundColor: Colors.inputBorder,
    marginHorizontal: Spacing.lg,
  },
  fareNote: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 17,
    color: Colors.mutedText,
    marginTop: -Spacing.sm,
  },
  arrivalTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 24,
    color: Colors.primary,
  },
  arrivalBody: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.mutedText,
  },
  driverCard: {
    flexDirection: 'row',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    ...Shadows.card,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.pillBackground,
    borderWidth: 2,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  avatarInitial: {
    fontFamily: Fonts.extraBold,
    fontSize: 20,
    color: Colors.primary,
  },
  avatarImage: {
    width: 52,
    height: 52,
    borderRadius: 26,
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
    gap: 4,
    justifyContent: 'center',
  },
  driverName: {
    fontFamily: Fonts.extraBold,
    fontSize: 18,
    color: Colors.black,
  },
  verifiedText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.mutedText,
  },
  carModel: {
    fontFamily: Fonts.bold,
    fontSize: 13,
    color: Colors.primary,
    marginTop: 4,
  },
  contactRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  contactBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderRadius: Radius.pill,
    backgroundColor: Colors.lightGray,
  },
  contactBtnLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
  },
  callBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
  },
  callBtnLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.white,
  },
  pressed: {
    opacity: 0.85,
  },
  secondaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.xs,
  },
  secondaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  secondaryText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.mutedText,
  },
  endRideBtn: {
    height: 52,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  endRideText: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.white,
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
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
  },
  modal: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    width: '100%',
    maxWidth: 340,
    gap: Spacing.md,
  },
  modalTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 18,
    color: Colors.black,
  },
  modalBody: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: Colors.mutedText,
  },
  modalActions: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.sm,
  },
  modalKeepBtn: {
    flex: 1,
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
    alignItems: 'center',
  },
  modalKeepText: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.black,
  },
  modalCancelBtn: {
    flex: 1,
    backgroundColor: Colors.danger,
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
    alignItems: 'center',
  },
  modalCancelText: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.white,
  },
});
