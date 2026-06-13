import { Ionicons } from "@expo/vector-icons";
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { Colors, Fonts, Radius, Spacing } from "@shedrives/ui/constants/theme";

type Props = {
  visible: boolean;
  planName: string;
  amount: number;
  interval: "weekly" | "monthly";
  // "Renew" / "Switch to" change the wording vs a first-time subscribe.
  actionLabel: string;
  loading: boolean;
  onClose: () => void;
  onConfirm: () => void;
};

function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString("en-NG")}`;
}

export function ConfirmSubscribeModal({
  visible,
  planName,
  amount,
  interval,
  actionLabel,
  loading,
  onClose,
  onConfirm,
}: Props) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={loading ? undefined : onClose}>
      <Pressable style={styles.backdrop} onPress={loading ? undefined : onClose}>
        <Pressable style={styles.modal} onPress={() => {}}>
          <View style={styles.iconCircle}>
            <Ionicons name="card-outline" size={28} color={Colors.primary} />
          </View>
          <Text style={styles.title}>{actionLabel}</Text>
          <Text style={styles.message}>
            You'll be charged {formatNaira(amount)} for the {planName} plan,
            billed every {interval === "weekly" ? "week" : "month"}.
          </Text>

          <View style={styles.actions}>
            <Pressable
              style={[styles.cancelBtn, loading && styles.btnDisabled]}
              onPress={onClose}
              disabled={loading}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </Pressable>
            <Pressable
              style={[styles.confirmBtn, loading && styles.btnDisabled]}
              onPress={onConfirm}
              disabled={loading}>
              {loading ? (
                <ActivityIndicator size="small" color={Colors.white} />
              ) : (
                <Text style={styles.confirmBtnText}>Pay {formatNaira(amount)}</Text>
              )}
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: Spacing.xl,
  },
  modal: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    width: "100%",
    maxWidth: 340,
    gap: Spacing.md,
    alignItems: "center",
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.pillBackground,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 18,
    color: Colors.black,
    textAlign: "center",
  },
  message: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: Colors.mutedText,
    textAlign: "center",
  },
  actions: {
    flexDirection: "row",
    gap: Spacing.md,
    marginTop: Spacing.sm,
    width: "100%",
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
    alignItems: "center",
  },
  cancelBtnText: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.black,
  },
  confirmBtn: {
    flex: 1,
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmBtnText: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.white,
  },
  btnDisabled: {
    opacity: 0.5,
  },
});
