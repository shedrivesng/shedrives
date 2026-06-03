import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, StyleSheet, Text, View, Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { useAnimatedPress } from '@shedrives/ui/hooks/use-animated-press';
import { RideRequest } from '@/data/requests';

type Props = {
  visible: boolean;
  request: RideRequest | null;
  onClose: () => void;
  onConfirm: () => void;
};

export function AcceptRideModal({ visible, request, onClose, onConfirm }: Props) {
  const confirmPress = useAnimatedPress();
  const cancelPress = useAnimatedPress();
  const insets = useSafeAreaInsets();

  if (!request) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom + 20, 40) }]}>
          <View style={styles.handle} />
          
          <View style={styles.header}>
            <View style={styles.avatar}>
              <Ionicons name="person" size={24} color={Colors.primary} />
            </View>
            <View style={styles.headerText}>
              <Text style={styles.name}>{request.name}</Text>
              <View style={styles.ratingRow}>
                <Ionicons name="star" size={14} color="#f5a623" />
                <Text style={styles.rating}>{request.rating.toFixed(1)}</Text>
              </View>
            </View>
            <View style={styles.priceContainer}>
              <Text style={styles.price}>{request.price}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.details}>
            <View style={styles.locationRow}>
              <View style={styles.timeline}>
                <View style={styles.dot} />
                <View style={styles.line} />
                <View style={[styles.dot, styles.dotDest]} />
              </View>
              <View style={styles.locationContent}>
                <View style={styles.locationItem}>
                  <Text style={styles.locationLabel}>PICKUP ({request.distanceMiles} mi, {request.etaMin} min)</Text>
                  <Text style={styles.locationValue}>{request.pickup}</Text>
                </View>
                <View style={styles.locationItem}>
                  <Text style={styles.locationLabel}>DROPOFF</Text>
                  <Text style={styles.locationValue}>{request.dropoff}</Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.buttons}>
            <Animated.View style={[styles.buttonWrap, cancelPress.style]}>
              <Pressable
                style={styles.cancel}
                onPress={onClose}
                onPressIn={cancelPress.onPressIn}
                onPressOut={cancelPress.onPressOut}>
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
            </Animated.View>
            <Animated.View style={[styles.buttonWrap, confirmPress.style, styles.confirmWrap]}>
              <Pressable
                style={styles.confirm}
                onPress={onConfirm}
                onPressIn={confirmPress.onPressIn}
                onPressOut={confirmPress.onPressOut}>
                <Text style={styles.confirmText}>Confirm Ride</Text>
              </Pressable>
            </Animated.View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  sheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    padding: Spacing.xl,
    paddingTop: Spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: '#E2E8F0',
    borderRadius: Radius.pill,
    marginBottom: Spacing.lg,
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontFamily: Fonts.extraBold,
    fontSize: 20,
    color: Colors.black,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rating: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.darkGray,
  },
  priceContainer: {
    alignItems: 'flex-end',
  },
  price: {
    fontFamily: Fonts.extraBold,
    fontSize: 22,
    color: Colors.primary,
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: Spacing.sm,
  },
  details: {
    marginVertical: Spacing.lg,
  },
  locationRow: {
    flexDirection: 'row',
  },
  timeline: {
    width: 24,
    alignItems: 'center',
    marginRight: Spacing.sm,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.primary,
    marginTop: 6,
  },
  dotDest: {
    backgroundColor: '#E53E3E',
  },
  line: {
    width: 2,
    flex: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 4,
  },
  locationContent: {
    flex: 1,
    gap: Spacing.lg,
  },
  locationItem: {
    justifyContent: 'center',
  },
  locationLabel: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: Colors.mutedText,
    marginBottom: 4,
  },
  locationValue: {
    fontFamily: Fonts.semiBold,
    fontSize: 16,
    color: Colors.black,
  },
  buttons: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.md,
  },
  buttonWrap: {
    flex: 1,
  },
  confirmWrap: {
    flex: 2,
  },
  cancel: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: Radius.pill,
    paddingVertical: 16,
    alignItems: 'center',
  },
  cancelText: {
    fontFamily: Fonts.semiBold,
    fontSize: 16,
    color: Colors.darkGray,
  },
  confirm: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    paddingVertical: 16,
    alignItems: 'center',
  },
  confirmText: {
    fontFamily: Fonts.semiBold,
    fontSize: 16,
    color: Colors.white,
  },
});
