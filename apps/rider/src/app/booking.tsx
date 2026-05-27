import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import MapView from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SosButton } from '@shedrives/ui/components/shared/sos-button';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import {
  NEARBY_DRIVERS,
  PAYMENT_METHODS,
  RIDE_TYPES,
  type NearbyDriver,
  type RideType,
  type RideTypeId,
} from '@/data/booking';
import { USER_PROFILE } from '@/data/profile';
import { useAnimatedPress } from '@shedrives/ui/hooks/use-animated-press';

const PH_REGION = {
  latitude: 4.8156,
  longitude: 7.0498,
  latitudeDelta: 0.04,
  longitudeDelta: 0.04,
};

type Step = 'confirm' | 'select';

function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`;
}

export default function BookingScreen() {
  const params = useLocalSearchParams<{ destLabel?: string; destAddress?: string }>();

  const pickup = USER_PROFILE.address;
  const destination = params.destAddress ?? 'Set destination';
  const destinationLabel = params.destLabel;

  const [step, setStep] = useState<Step>('confirm');
  const [rideTypeId, setRideTypeId] = useState<RideTypeId>('economy');
  const [driverId, setDriverId] = useState<string>(
    NEARBY_DRIVERS.find((d) => d.topRated)?.id ?? NEARBY_DRIVERS[0].id
  );
  const [paymentId, setPaymentId] = useState<string>(PAYMENT_METHODS[0].id);
  const [driverPickerOpen, setDriverPickerOpen] = useState(false);

  const selectedRideType = RIDE_TYPES.find((r) => r.id === rideTypeId)!;
  const selectedDriver = NEARBY_DRIVERS.find((d) => d.id === driverId)!;
  const selectedPayment = PAYMENT_METHODS.find((p) => p.id === paymentId)!;

  const handleContinue = () => setStep('select');

  const handleConfirmRide = () => {
    router.replace({
      pathname: '/ride-tracking',
      params: {
        driverId: selectedDriver.id,
        rideTypeId: selectedRideType.id,
        pickup,
        destination,
      },
    } as Href);
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <MapView style={StyleSheet.absoluteFillObject} initialRegion={PH_REGION} />

      <SafeAreaView edges={['top']} pointerEvents="box-none" style={styles.topOverlay}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.backButton}>
          <Ionicons name="chevron-back" size={22} color={Colors.black} />
        </Pressable>
        <SosButton />
      </SafeAreaView>

      <View style={styles.sheetWrap} pointerEvents="box-none">
        <View style={styles.sheet}>
          <View style={styles.handle} />
          {step === 'confirm' ? (
            <ConfirmStep
              pickup={pickup}
              destination={destination}
              destinationLabel={destinationLabel}
              onContinue={handleContinue}
            />
          ) : (
            <SelectStep
              driver={selectedDriver}
              rideTypeId={rideTypeId}
              onChangeRideType={setRideTypeId}
              onOpenDriverPicker={() => setDriverPickerOpen(true)}
              paymentLabel={selectedPayment.label}
              paymentIcon={selectedPayment.icon}
              onConfirm={handleConfirmRide}
            />
          )}
        </View>
      </View>

      <DriverPickerModal
        visible={driverPickerOpen}
        currentDriverId={driverId}
        onSelect={(id) => {
          setDriverId(id);
          setDriverPickerOpen(false);
        }}
        onClose={() => setDriverPickerOpen(false)}
      />
    </View>
  );
}

type ConfirmStepProps = {
  pickup: string;
  destination: string;
  destinationLabel?: string;
  onContinue: () => void;
};

function ConfirmStep({ pickup, destination, destinationLabel, onContinue }: ConfirmStepProps) {
  return (
    <View style={styles.stepContent}>
      <View style={styles.titleBlock}>
        <Text style={styles.title}>Confirm your trip</Text>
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
            <Text style={styles.routeLabel}>Pickup</Text>
            <Text style={styles.routeValue}>{pickup}</Text>
          </View>
          <View style={styles.routeBlock}>
            <Text style={styles.routeLabel}>Drop-off{destinationLabel ? ` · ${destinationLabel}` : ''}</Text>
            <Text style={styles.routeValue}>{destination}</Text>
          </View>
        </View>
      </View>

      <PrimaryButton label="Continue" onPress={onContinue} />
    </View>
  );
}

type SelectStepProps = {
  driver: NearbyDriver;
  rideTypeId: RideTypeId;
  onChangeRideType: (id: RideTypeId) => void;
  onOpenDriverPicker: () => void;
  paymentLabel: string;
  paymentIcon: React.ComponentProps<typeof Ionicons>['name'];
  onConfirm: () => void;
};

function SelectStep({
  driver,
  rideTypeId,
  onChangeRideType,
  onOpenDriverPicker,
  paymentLabel,
  paymentIcon,
  onConfirm,
}: SelectStepProps) {
  return (
    <View style={styles.stepContent}>
      <DriverCard driver={driver} onPress={onOpenDriverPicker} />

      <View style={styles.rideTypeList}>
        {RIDE_TYPES.map((type) => (
          <RideTypeRow
            key={type.id}
            type={type}
            selected={rideTypeId === type.id}
            onPress={() => onChangeRideType(type.id)}
          />
        ))}
      </View>

      <View style={styles.utilityRow}>
        <Pressable
          onPress={() => { /* TODO: payment picker */ }}
          hitSlop={6}
          style={styles.utilityItem}>
          <Ionicons name={paymentIcon} size={16} color={Colors.black} />
          <Text style={styles.utilityText} numberOfLines={1}>
            {paymentLabel}
          </Text>
          <Ionicons name="chevron-down" size={14} color={Colors.mutedText} />
        </Pressable>
        <Pressable
          onPress={() => { /* TODO: promo */ }}
          hitSlop={6}
          style={styles.utilityItem}>
          <Ionicons name="pricetag-outline" size={16} color={Colors.primary} />
          <Text style={[styles.utilityText, { color: Colors.primary }]}>Add Promo</Text>
        </Pressable>
      </View>

      <PrimaryButton label="Confirm this ride" onPress={onConfirm} />
    </View>
  );
}

function DriverCard({ driver, onPress }: { driver: NearbyDriver; onPress: () => void }) {
  const press = useAnimatedPress(0.98);
  return (
    <Animated.View style={press.style}>
      <Pressable
        onPress={onPress}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        style={styles.driverCard}>
        <View style={styles.driverAvatar}>
          <Text style={styles.driverInitial}>{driver.initial}</Text>
          <View style={styles.driverAvatarBadge}>
            <Ionicons name="checkmark" size={10} color={Colors.white} />
          </View>
        </View>
        <View style={styles.driverInfo}>
          <Text style={styles.driverName} numberOfLines={1}>
            {driver.name}
          </Text>
          <Text style={styles.driverMeta}>
            <Text style={styles.star}>★ </Text>
            {driver.rating.toFixed(1)} • {driver.waitMins} mins away
          </Text>
        </View>
        {driver.topRated ? (
          <View style={styles.topRatedPill}>
            <Text style={styles.topRatedText}>Top Rated</Text>
          </View>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

function RideTypeRow({
  type,
  selected,
  onPress,
}: {
  type: RideType;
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
        <View style={[styles.rideIcon, selected && styles.rideIconSelected]}>
          <Ionicons name={type.icon} size={22} color={selected ? Colors.primary : Colors.mutedText} />
        </View>
        <View style={styles.rideInfo}>
          <Text style={[styles.rideName, selected && styles.rideNameSelected]}>{type.name}</Text>
          <Text style={styles.rideMeta}>Wait: {type.waitMins} {type.waitMins === 1 ? 'min' : 'mins'}</Text>
        </View>
        <Text style={[styles.ridePrice, selected && styles.ridePriceSelected]}>
          {formatNaira(type.priceNgn)}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

type DriverPickerProps = {
  visible: boolean;
  currentDriverId: string;
  onSelect: (id: string) => void;
  onClose: () => void;
};

function DriverPickerModal({ visible, currentDriverId, onSelect, onClose }: DriverPickerProps) {
  const sortedDrivers = useMemo(
    () => [...NEARBY_DRIVERS].sort((a, b) => a.waitMins - b.waitMins),
    []
  );

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.modalBackdrop} onPress={onClose}>
        <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
          <View style={styles.handle} />
          <Text style={styles.modalTitle}>Choose your driver</Text>
          <Text style={styles.modalSubtitle}>
            {sortedDrivers.length} drivers near your pickup
          </Text>

          <ScrollView style={styles.modalList} showsVerticalScrollIndicator={false}>
            {sortedDrivers.map((driver) => {
              const selected = currentDriverId === driver.id;
              return (
                <Pressable
                  key={driver.id}
                  onPress={() => onSelect(driver.id)}
                  style={[styles.pickerRow, selected && styles.pickerRowSelected]}>
                  <View style={styles.pickerAvatar}>
                    <Text style={styles.driverInitial}>{driver.initial}</Text>
                  </View>
                  <View style={styles.pickerInfo}>
                    <View style={styles.pickerNameRow}>
                      <Text style={styles.pickerName}>{driver.name}</Text>
                      {driver.topRated ? (
                        <View style={styles.topRatedPill}>
                          <Text style={styles.topRatedText}>Top Rated</Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={styles.pickerMeta}>
                      <Text style={styles.star}>★ </Text>
                      {driver.rating.toFixed(1)} • {driver.waitMins} mins away • {driver.carModel}
                    </Text>
                  </View>
                  {selected ? (
                    <View style={styles.selectedDot}>
                      <Ionicons name="checkmark" size={14} color={Colors.white} />
                    </View>
                  ) : (
                    <View style={styles.unselectedDot} />
                  )}
                </Pressable>
              );
            })}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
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
    color: Colors.mutedText,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  routeValue: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.black,
    lineHeight: 20,
  },
  driverCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.lg,
  },
  driverAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.white,
    borderWidth: 2,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  driverInitial: {
    fontFamily: Fonts.extraBold,
    fontSize: 18,
    color: Colors.primary,
  },
  driverAvatarBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.primary,
    borderWidth: 2,
    borderColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverInfo: {
    flex: 1,
    gap: 2,
  },
  driverName: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  driverMeta: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
  },
  star: {
    color: Colors.primary,
    fontFamily: Fonts.bold,
  },
  topRatedPill: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    backgroundColor: Colors.white,
  },
  topRatedText: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    color: Colors.primary,
    letterSpacing: 0.4,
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
  rideIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#eaeaea',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rideIconSelected: {
    backgroundColor: Colors.white,
  },
  rideInfo: {
    flex: 1,
    gap: 2,
  },
  rideName: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
  },
  rideNameSelected: {
    fontFamily: Fonts.bold,
    color: Colors.primary,
  },
  rideMeta: {
    fontFamily: Fonts.regular,
    fontSize: 12,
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xxl,
    gap: Spacing.sm,
    maxHeight: '70%',
  },
  modalTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 20,
    color: Colors.black,
  },
  modalSubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
    marginBottom: Spacing.sm,
  },
  modalList: {
    gap: Spacing.md,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: Colors.lightGray,
    marginBottom: Spacing.sm,
  },
  pickerRowSelected: {
    backgroundColor: Colors.pillBackground,
    borderColor: Colors.primary,
  },
  pickerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.white,
    borderWidth: 2,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerInfo: {
    flex: 1,
    gap: 2,
  },
  pickerNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  pickerName: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.black,
  },
  pickerMeta: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
  },
  selectedDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unselectedDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: Colors.inactiveDot,
  },
});
