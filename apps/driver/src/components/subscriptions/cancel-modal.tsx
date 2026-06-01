import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { Colors, Fonts, Radius, Spacing } from "@shedrives/ui/constants/theme";

type Props = {
  visible: boolean;
  onClose: () => void;
  onAgree: () => void;
};

export function CancelSubscriptionModal({ visible, onClose, onAgree }: Props) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.modal} onPress={() => {}}>
          <Text style={styles.title}>Cancel subscription?</Text>
          <Text style={styles.message}>
            Your subscription will end after your current billing period. You'll
            lose access to all premium features.
          </Text>
          <View style={styles.actions}>
            <Pressable style={styles.disagreeBtn} onPress={onClose}>
              <Text style={styles.disagreeBtnText}>Disagree</Text>
            </Pressable>
            <Pressable style={styles.agreeBtn} onPress={onAgree}>
              <Text style={styles.agreeBtnText}>Agree</Text>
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
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 18,
    color: Colors.black,
  },
  message: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: Colors.mutedText,
  },
  actions: {
    flexDirection: "row",
    gap: Spacing.md,
    marginTop: Spacing.sm,
  },
  disagreeBtn: {
    flex: 1,
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
    alignItems: "center",
  },
  disagreeBtnText: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.black,
  },
  agreeBtn: {
    flex: 1,
    backgroundColor: Colors.danger,
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
    alignItems: "center",
  },
  agreeBtnText: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.white,
  },
});
