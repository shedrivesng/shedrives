import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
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

import { SosButton } from '@shedrives/ui/components/shared/sos-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { NEARBY_DRIVERS, RIDE_TYPES } from '@/data/booking';

const PH_REGION = {
  latitude: 4.8156,
  longitude: 7.0498,
  latitudeDelta: 0.03,
  longitudeDelta: 0.03,
};

export default function RideTrackingScreen() {
  const params = useLocalSearchParams<{
    rideId?: string;
    driverId?: string;
    rideTypeId?: string;
    fare?: string;
    driverName?: string;
  }>();

  const driver =
    NEARBY_DRIVERS.find((d) => d.id === params.driverId) ?? NEARBY_DRIVERS[0];
  const rideType =
    RIDE_TYPES.find((r) => r.id === params.rideTypeId) ?? RIDE_TYPES[0];

  const firstName = driver.name.split(' ')[0];
  const insets = useSafeAreaInsets();

  const [cancelVisible, setCancelVisible] = useState(false);

  const openChat = () =>
    router.push({ pathname: '/chat/[id]', params: { id: driver.id } });

  // TEMP (for UI testing): in production the DRIVER ends the ride; this lets us
  // preview the rider's ride-completed summary. Replace with a real "ride ended"
  // signal from the backend later.
  const endRideForTesting = () =>
    router.replace({
      pathname: '/ride-summary',
      params: {
        rideId: params.rideId,
        driverId: params.driverId,
        rideTypeId: rideType.id,
        fare: params.fare,
        driverName: params.driverName,
      },
    } as Href);

  const shareTrip = () =>
    Share.share({
      message:
        `I'm on a SheDrives ride with ${driver.name} (${driver.carModel}, ` +
        `plate ${driver.plateNo}), arriving in ${driver.waitMins} mins. ` +
        `Track me: https://shedrives.ng/t/${driver.id}`,
    });

  const openSafety = () => router.push('/profile/support' as Href);

  const confirmCancel = () => {
    setCancelVisible(false);
    router.push({ pathname: '/cancel-ride', params: { rideId: params.rideId } } as Href);
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <MapView style={StyleSheet.absoluteFillObject} initialRegion={PH_REGION} />

      <SafeAreaView edges={['top']} pointerEvents="box-none" style={styles.topOverlay}>
        <SosButton />
      </SafeAreaView>

      <View style={styles.sheetWrap} pointerEvents="box-none">
        <View style={[styles.sheet, { paddingBottom: insets.bottom + Spacing.lg }]}>
          <View style={styles.handle} />

          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}>
            <View style={styles.arrivalBlock}>
              <Text style={styles.arrivalTitle}>Arriving in {driver.waitMins} mins</Text>
              <Text style={styles.arrivalBody}>{firstName} is approaching your pickup point</Text>
            </View>

            <View style={styles.platePill}>
              <Text style={styles.plateText}>Plate No: {driver.plateNo}</Text>
            </View>

            <View style={styles.driverCard}>
              <View style={styles.avatar}>
                <Text style={styles.avatarInitial}>{driver.initial}</Text>
                <View style={styles.avatarBadge}>
                  <Ionicons name="checkmark" size={10} color={Colors.white} />
                </View>
              </View>
              <View style={styles.driverInfo}>
                <Text style={styles.driverName}>{driver.name}</Text>
                <View style={styles.driverMetaRow}>
                  <Text style={styles.ratingText}>
                    <Text style={styles.star}>★ </Text>
                    {driver.rating.toFixed(1)}
                  </Text>
                  <View style={styles.metaDot} />
                  <Text style={styles.verifiedText}>Verified Rider</Text>
                </View>
                <Text style={styles.carModel}>{driver.carModel}</Text>
                <Text style={styles.carSubtitle}>{rideType.name}</Text>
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
              <Pressable
                onPress={shareTrip}
                hitSlop={6}
                style={styles.secondaryItem}>
                <Ionicons name="share-outline" size={18} color={Colors.mutedText} />
                <Text style={styles.secondaryText}>Share Trip Details</Text>
              </Pressable>
              <Pressable
                onPress={openSafety}
                hitSlop={6}
                style={styles.secondaryItem}>
                <Ionicons name="shield-outline" size={18} color={Colors.mutedText} />
                <Text style={styles.secondaryText}>Safety Center</Text>
              </Pressable>
            </View>

            {/* TEMP test button — preview the ride-completed summary. The
                driver ends rides in production; remove once that's wired. */}
            <Pressable onPress={endRideForTesting} style={styles.endRideBtn}>
              <Text style={styles.endRideText}>End ride (test)</Text>
            </Pressable>

            <Pressable
              onPress={() => setCancelVisible(true)}
              hitSlop={10}
              style={styles.cancelBtn}>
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
              {firstName} is already on the way. Cancelling now may affect your
              rating and could incur a fee.
            </Text>
            <View style={styles.modalActions}>
              <Pressable
                style={styles.modalKeepBtn}
                onPress={() => setCancelVisible(false)}>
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
    // top: 0,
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
  platePill: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    backgroundColor: Colors.pillBackground,
  },
  plateText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.black,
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
  },
  driverName: {
    fontFamily: Fonts.extraBold,
    fontSize: 18,
    color: Colors.black,
  },
  driverMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  ratingText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.black,
  },
  star: {
    color: Colors.primary,
    fontFamily: Fonts.bold,
  },
  metaDot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: Colors.mutedText,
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
  carSubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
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
