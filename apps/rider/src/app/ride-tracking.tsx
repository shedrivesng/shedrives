import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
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
import MapView from 'react-native-maps';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { getRide, supabase, type Ride } from '@shedrives/api';
import { PulseMarker } from '@shedrives/ui/components/map/pulse-marker';
import { SosButton } from '@shedrives/ui/components/shared/sos-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { useLiveLocation } from '@/lib/use-live-location';

const PH_REGION = {
  latitude: 4.8156,
  longitude: 7.0498,
  latitudeDelta: 0.03,
  longitudeDelta: 0.03,
};

// Safety re-fetch interval, in case a realtime event is ever missed.
const SAFETY_MS = 20000;

export default function RideTrackingScreen() {
  const params = useLocalSearchParams<{ rideId?: string; fare?: string }>();
  const rideId = params.rideId;
  const insets = useSafeAreaInsets();

  const [ride, setRide] = useState<Ride | null>(null);
  const [cancelVisible, setCancelVisible] = useState(false);
  const mapRef = useRef<MapView>(null);
  const live = useLiveLocation();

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
      setRide(r);
      if (r.status === 'completed') {
        router.replace({
          pathname: '/ride-summary',
          params: {
            rideId: r.id,
            driverId: r.driver_id ?? '',
            rideTypeId: r.ride_type ?? '',
            fare: String(r.fare ?? params.fare ?? ''),
            driverName: r.driver_name ?? '',
          },
        } as Href);
      } else if (r.status === 'cancelled') {
        router.replace('/(tabs)/home' as Href);
      }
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
  const initial = driverName.trim().charAt(0).toUpperCase() || 'D';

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

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <MapView ref={mapRef} style={StyleSheet.absoluteFillObject} initialRegion={PH_REGION}>
        {live ? <PulseMarker coordinate={live} /> : null}
      </MapView>

      <SafeAreaView edges={['top']} pointerEvents="box-none" style={styles.topOverlay}>
        <SosButton />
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
            ) : (
              <>
                <View style={styles.arrivalBlock}>
                  <Text style={styles.arrivalTitle}>Driver on the way</Text>
                  <Text style={styles.arrivalBody}>{firstName} is heading to your pickup point</Text>
                </View>

                <View style={styles.driverCard}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarInitial}>{initial}</Text>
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
                    onPress={() => Linking.openURL('tel:+2348000000000')}
                    style={({ pressed }) => [styles.callBtn, pressed && styles.pressed]}>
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

            <Pressable onPress={() => setCancelVisible(true)} hitSlop={10} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>Cancel ride</Text>
            </Pressable>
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
    borderColor: '#f0e6eb',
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
