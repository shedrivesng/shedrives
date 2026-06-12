import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

import { formatNaira, type ScheduledRide } from '@/data/scheduled-rides';

type Props = {
  ride: ScheduledRide | null;
  onClose: () => void;
  onDeschedule: (ride: ScheduledRide) => void;
};

export function ScheduledRideDetailSheet({ ride, onClose, onDeschedule }: Props) {
  const insets = useSafeAreaInsets();
  const visible = ride !== null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        {ride ? (
          <Pressable
            style={[styles.sheet, { paddingBottom: insets.bottom + Spacing.lg }]}
            onPress={(e) => e.stopPropagation()}>
            <View style={styles.handle} />

            <View style={styles.titleBlock}>
              <Text style={styles.title}>Scheduled ride</Text>
              <Text style={styles.window}>{ride.windowLabel}</Text>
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

            <View style={styles.infoRow}>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Driver</Text>
                <Text style={styles.infoValue}>
                  {ride.driverName || 'Not yet assigned'}
                </Text>
              </View>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Fare</Text>
                <Text style={styles.infoValue}>{formatNaira(ride.price)}</Text>
              </View>
            </View>

            <View style={styles.noteRow}>
              <Ionicons name="information-circle-outline" size={16} color={Colors.mutedText} />
              <Text style={styles.noteText}>
                Descheduling may incur a cancellation fee.
              </Text>
            </View>

            <View style={styles.actions}>
              <Pressable style={styles.descheduleBtn} onPress={() => onDeschedule(ride)}>
                <Text style={styles.descheduleLabel}>Deschedule ride</Text>
              </Pressable>
              <Pressable style={styles.keepBtn} onPress={onClose}>
                <Text style={styles.keepLabel}>Keep ride</Text>
              </Pressable>
            </View>
          </Pressable>
        ) : null}
      </Pressable>
    </Modal>
  );
}

const BUTTON_HEIGHT = 54;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingTop: Spacing.md,
    paddingHorizontal: Spacing.xl,
    gap: Spacing.lg,
  },
  handle: {
    width: 48,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.pillBackground,
    alignSelf: 'center',
  },
  titleBlock: {
    gap: 2,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 20,
    color: Colors.black,
  },
  window: {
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
  infoRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  infoItem: {
    flex: 1,
    gap: 2,
  },
  infoLabel: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.mutedText,
  },
  infoValue: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  noteText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
  },
  actions: {
    gap: Spacing.sm,
  },
  descheduleBtn: {
    height: BUTTON_HEIGHT,
    borderRadius: Radius.pill,
    backgroundColor: Colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  descheduleLabel: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.white,
  },
  keepBtn: {
    height: BUTTON_HEIGHT,
    borderRadius: Radius.pill,
    backgroundColor: '#F0F0F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  keepLabel: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.black,
  },
});
