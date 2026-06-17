import { Ionicons } from "@expo/vector-icons";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { Colors, Fonts, Radius, Spacing } from "@shedrives/ui/constants/theme";

type Props = {
  visible: boolean;
  // Go add the payout account (navigates to the Payment screen's sheet).
  onAdd: () => void;
  // Dismiss for now — we'll nudge again later.
  onClose: () => void;
};

// Occasional reminder shown on Home until the driver adds a payout account.
// SheDrives holds no money, so riders pay the driver directly — without an
// account on file the driver has nowhere to be paid.
export function PayoutPromptModal({ visible, onAdd, onClose }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.card}>
          <View style={styles.badge}>
            <Ionicons name="card-outline" size={32} color={Colors.primary} />
          </View>
          <Text style={styles.title}>Add your payout account</Text>
          <Text style={styles.body}>
            Riders pay you directly, so we need your bank account on file. Add it
            now so you never miss a payment.
          </Text>
          <Pressable
            style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
            onPress={onAdd}>
            <Text style={styles.primaryLabel}>Add payout account</Text>
          </Pressable>
          <Pressable onPress={onClose} hitSlop={8} style={styles.laterBtn}>
            <Text style={styles.laterLabel}>Maybe later</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.45)",
    paddingHorizontal: Spacing.xl,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  card: {
    width: "100%",
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    alignItems: "center",
    gap: Spacing.sm,
  },
  badge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.pillBackground,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.xs,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 20,
    color: Colors.black,
    textAlign: "center",
  },
  body: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: Colors.mutedText,
    textAlign: "center",
    marginBottom: Spacing.sm,
  },
  primaryBtn: {
    alignSelf: "stretch",
    backgroundColor: Colors.primary,
    borderRadius: Radius.lg,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryLabel: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.white,
  },
  laterBtn: {
    paddingVertical: Spacing.sm,
  },
  laterLabel: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.mutedText,
  },
  pressed: {
    opacity: 0.9,
  },
});
