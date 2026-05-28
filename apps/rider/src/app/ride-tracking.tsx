import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import MapView from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';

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
    driverId?: string;
    rideTypeId?: string;
  }>();

  const driver =
    NEARBY_DRIVERS.find((d) => d.id === params.driverId) ?? NEARBY_DRIVERS[0];
  const rideType =
    RIDE_TYPES.find((r) => r.id === params.rideTypeId) ?? RIDE_TYPES[0];

  const firstName = driver.name.split(' ')[0];

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <MapView style={StyleSheet.absoluteFillObject} initialRegion={PH_REGION} />

      <SafeAreaView edges={['top']} pointerEvents="box-none" style={styles.topOverlay}>
        <SosButton />
      </SafeAreaView>

      <View style={styles.sheetWrap} pointerEvents="box-none">
        <View style={styles.sheet}>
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
                onPress={() => { /* TODO: open in-app chat */ }}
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
                onPress={() => { /* TODO: share trip details */ }}
                hitSlop={6}
                style={styles.secondaryItem}>
                <Ionicons name="share-outline" size={18} color={Colors.mutedText} />
                <Text style={styles.secondaryText}>Share Trip Details</Text>
              </Pressable>
              <Pressable
                onPress={() => { /* TODO: safety center */ }}
                hitSlop={6}
                style={styles.secondaryItem}>
                <Ionicons name="shield-outline" size={18} color={Colors.mutedText} />
                <Text style={styles.secondaryText}>Safety Center</Text>
              </Pressable>
            </View>

            <Pressable
              onPress={() => router.back()}
              hitSlop={10}
              style={styles.cancelBtn}>
              <Text style={styles.cancelText}>Cancel ride</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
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
    paddingBottom: Spacing.xl,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: -4 },
    shadowRadius: 12,
    elevation: 8,
    maxHeight: '70%',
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
  cancelBtn: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  cancelText: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.danger,
  },
});
