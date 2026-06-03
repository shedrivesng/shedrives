import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  onEnd: () => void;
};

export function EndRideModal({ visible, onClose, onEnd }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.card} onPress={() => {}}>
          <View style={styles.badge}>
            <Ionicons name="flag" size={26} color={Colors.danger} />
          </View>
          <Text style={styles.title}>End ride?</Text>
          <Text style={styles.body}>
            Only end the ride once you’ve dropped the rider off. The fare will be finalised.
          </Text>
          <View style={styles.actions}>
            <Pressable style={styles.endButton} onPress={onEnd}>
              <Text style={styles.endLabel}>End ride</Text>
            </Pressable>
            <Pressable style={styles.cancelButton} onPress={onClose}>
              <Text style={styles.cancelLabel}>Keep going</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const BUTTON_HEIGHT = 56;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    gap: Spacing.md,
    alignItems: 'center',
  },
  badge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FFF1F1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 22,
    color: Colors.black,
    textAlign: 'center',
  },
  body: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.mutedText,
    textAlign: 'center',
  },
  actions: {
    marginTop: Spacing.sm,
    gap: Spacing.sm,
    width: '100%',
  },
  endButton: {
    height: BUTTON_HEIGHT,
    borderRadius: Radius.pill,
    backgroundColor: Colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  endLabel: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.white,
  },
  cancelButton: {
    height: BUTTON_HEIGHT,
    borderRadius: Radius.pill,
    backgroundColor: '#F0F0F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelLabel: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.black,
  },
});
