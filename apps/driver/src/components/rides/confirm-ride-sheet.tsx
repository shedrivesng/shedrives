import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

import { formatNaira, type ScheduledRide } from '@/data/scheduled-rides';

type Props = {
  ride: ScheduledRide | null;
  onClose: () => void;
  onConfirm: (ride: ScheduledRide) => void;
};

export function ConfirmRideSheet({ ride, onClose, onConfirm }: Props) {
  const insets = useSafeAreaInsets();
  const visible = ride !== null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      {/* Tapping the backdrop closes the sheet */}
      <Pressable style={styles.backdrop} onPress={onClose}>
        {ride ? (
          <Pressable
            style={[styles.sheet, { paddingBottom: insets.bottom + Spacing.lg }]}
            onPress={(e) => e.stopPropagation()}>
            <View style={styles.handle} />

            <View style={styles.titleBlock}>
              <Text style={styles.title}>Confirm scheduled ride</Text>
              <Text style={styles.subtitle}>{ride.windowLabel}</Text>
            </View>

            <View style={styles.routeCard}>
              <View style={styles.timeline}>
                <View style={styles.pickupDot}>
                  <View style={styles.pickupDotInner} />
                </View>
                <View style={styles.connector} />
                <Ionicons name="location" size={18} color={Colors.primary} />
              </View>
              <View style={styles.routeText}>
                <View style={styles.routeBlock}>
                  <Text style={styles.routeLabel}>Pickup</Text>
                  <Text style={styles.routeValue}>{ride.pickup}</Text>
                </View>
                <View style={styles.routeBlock}>
                  <Text style={styles.routeLabel}>Drop-off</Text>
                  <Text style={styles.routeValue}>{ride.dropoff}</Text>
                </View>
              </View>
            </View>

            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>You earn</Text>
              <Text style={styles.priceValue}>{formatNaira(ride.price)}</Text>
            </View>

            <PrimaryButton
              label="Confirm ride"
              onPress={() => onConfirm(ride)}
            />
          </Pressable>
        ) : (
          <View />
        )}
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.sm,
    gap: Spacing.lg,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.inactiveDot,
    alignSelf: 'center',
    marginBottom: Spacing.sm,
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
    fontFamily: Fonts.medium,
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
  timeline: {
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
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: '#f0e6eb',
    borderBottomWidth: 1,
    borderBottomColor: '#f0e6eb',
  },
  priceLabel: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  priceValue: {
    fontFamily: Fonts.extraBold,
    fontSize: 22,
    color: Colors.primary,
  },
});
