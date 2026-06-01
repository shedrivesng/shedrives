import * as Haptics from "expo-haptics";
import { useCallback, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { TextField } from "@shedrives/ui/components/auth/text-field";
import { PrimaryButton } from "@shedrives/ui/components/ui/primary-button";
import { Colors, Fonts, Radius, Spacing } from "@shedrives/ui/constants/theme";

type Props = {
  visible: boolean;
  onClose: () => void;
  initialBankName?: string;
  initialAccountNumber?: string;
  initialAccountName?: string;
  onSave?: (data: {
    bankName: string;
    accountNumber: string;
    accountName: string;
  }) => void;
};

export function PayoutAccountSheet({
  visible,
  onClose,
  initialBankName = "",
  initialAccountNumber = "",
  initialAccountName = "",
  onSave,
}: Props) {
  const [bankName, setBankName] = useState(initialBankName);
  const [accountNumber, setAccountNumber] = useState(initialAccountNumber);
  const [accountName, setAccountName] = useState(initialAccountName);

  const canSave =
    bankName.trim().length >= 2 &&
    accountNumber.length === 10 &&
    accountName.trim().length >= 2;

  const handleSave = useCallback(() => {
    if (!canSave) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onSave?.({
      bankName: bankName.trim(),
      accountNumber,
      accountName: accountName.trim(),
    });
    handleClose();
  }, [canSave, bankName, accountNumber, accountName, onSave]);

  const handleClose = useCallback(() => {
    setBankName(initialBankName);
    setAccountNumber(initialAccountNumber);
    setAccountName(initialAccountName);
    onClose();
  }, [initialBankName, initialAccountNumber, initialAccountName, onClose]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}>
      <Pressable style={styles.backdrop} onPress={handleClose}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.keyboardAvoid}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <View style={styles.handle} />

            <ScrollView
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              <Text style={styles.title}>Update Payout Account</Text>

              <TextField
                label="Bank Name"
                value={bankName}
                onChangeText={setBankName}
                placeholder="e.g. GTBank"
                autoCapitalize="words"
              />
              <TextField
                label="Account Number"
                value={accountNumber}
                onChangeText={(t) =>
                  setAccountNumber(t.replace(/\D/g, "").slice(0, 10))
                }
                placeholder="0123456789"
                keyboardType="number-pad"
                maxLength={10}
              />
              <TextField
                label="Account Name"
                value={accountName}
                onChangeText={setAccountName}
                placeholder="Account holder name"
                autoCapitalize="words"
              />

              <View style={styles.footer}>
                <PrimaryButton
                  label="Update Account"
                  onPress={handleSave}
                  disabled={!canSave}
                />
              </View>
            </ScrollView>
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  keyboardAvoid: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    maxHeight: "90%",
    paddingTop: Spacing.md,
  },
  handle: {
    width: 48,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.pillBackground,
    alignSelf: "center",
    marginBottom: Spacing.lg,
  },
  content: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xl,
    gap: Spacing.lg,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.black,
    marginBottom: Spacing.md,
  },
  footer: {
    marginTop: Spacing.lg,
  },
});
