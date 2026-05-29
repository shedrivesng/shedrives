import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { useAnimatedPress } from '@shedrives/ui/hooks/use-animated-press';
import { Animated } from 'react-native';

type Props = {
  visible: boolean;
  onClose: () => void;
  onConfirmDecline: () => void;
};

export function DeclineRideModal({ visible, onClose, onConfirmDecline }: Props) {
  const confirmPress = useAnimatedPress();
  const cancelPress = useAnimatedPress();
  const insets = useSafeAreaInsets();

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
          
          <View style={styles.iconContainer}>
            <Ionicons name="warning" size={32} color="#E53E3E" />
          </View>
          
          <Text style={styles.title}>Decline Ride?</Text>
          <Text style={styles.message}>
            Are you sure you want to decline this ride request?
          </Text>

          <View style={styles.buttons}>
            <Animated.View style={[styles.buttonWrap, cancelPress.style]}>
              <Pressable
                style={styles.cancel}
                onPress={onClose}
                onPressIn={cancelPress.onPressIn}
                onPressOut={cancelPress.onPressOut}>
                <Text style={styles.cancelText}>No, Keep It</Text>
              </Pressable>
            </Animated.View>
            <Animated.View style={[styles.buttonWrap, confirmPress.style]}>
              <Pressable
                style={styles.confirm}
                onPress={onConfirmDecline}
                onPressIn={confirmPress.onPressIn}
                onPressOut={confirmPress.onPressOut}>
                <Text style={styles.confirmText}>Yes, Decline</Text>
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
    alignItems: 'center',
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
    marginBottom: Spacing.xl,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFF5F5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 22,
    color: Colors.black,
    marginBottom: Spacing.xs,
  },
  message: {
    fontFamily: Fonts.regular,
    fontSize: 16,
    color: Colors.mutedText,
    textAlign: 'center',
    marginBottom: Spacing.xl,
  },
  buttons: {
    flexDirection: 'row',
    gap: Spacing.md,
    width: '100%',
  },
  buttonWrap: {
    flex: 1,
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
    backgroundColor: '#E53E3E',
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
