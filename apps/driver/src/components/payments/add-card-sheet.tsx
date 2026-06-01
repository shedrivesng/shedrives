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

import type { SavedCard } from "@/data/payments";

type Props = {
  visible: boolean;
  onClose: () => void;
  onAdd: (card: Omit<SavedCard, "id">) => void;
};

// Auto-format card number as "XXXX XXXX XXXX XXXX" for input legibility.
function formatCardNumber(text: string): string {
  return text
    .replace(/\D/g, "")
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, "$1 ");
}

// Auto-format expiry as MM/YY.
function formatExpiry(text: string): string {
  const digits = text.replace(/\D/g, "").slice(0, 4);
  if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return digits;
}

function detectBrand(rawNumber: string): SavedCard["brand"] {
  const n = rawNumber.replace(/\D/g, "");
  if (n.startsWith("4")) return "visa";
  if (/^5[1-5]/.test(n)) return "mastercard";
  return "verve";
}

export function AddCardSheet({ visible, onClose, onAdd }: Props) {
  const [cardNumber, setCardNumber] = useState("");
  const [nameOnCard, setNameOnCard] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [billingAddress, setBillingAddress] = useState("");

  const rawNumber = cardNumber.replace(/\s/g, "");
  const canSubmit =
    rawNumber.length === 16 &&
    nameOnCard.trim().length >= 2 &&
    expiry.length === 5 &&
    cvv.length >= 3 &&
    billingAddress.trim().length >= 4;

  const reset = useCallback(() => {
    setCardNumber("");
    setNameOnCard("");
    setExpiry("");
    setCvv("");
    setBillingAddress("");
  }, []);

  const close = useCallback(() => {
    reset();
    onClose();
  }, [onClose, reset]);

  const submit = useCallback(() => {
    if (!canSubmit) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onAdd({
      brand: detectBrand(rawNumber),
      last4: rawNumber.slice(-4),
      expiry,
      nameOnCard: nameOnCard.trim(),
      billingAddress: billingAddress.trim(),
    });
    reset();
  }, [canSubmit, rawNumber, expiry, nameOnCard, billingAddress, onAdd, reset]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.keyboardAvoid}
          enabled>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <View style={styles.handle} />
            <Text style={styles.title}>Add new card</Text>
            <Text style={styles.subtitle}>
              Your card details are encrypted and used only for subscription
              renewal.
            </Text>

            <ScrollView
              contentContainerStyle={styles.form}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              <TextField
                label="Card number"
                required
                value={cardNumber}
                onChangeText={(t) => setCardNumber(formatCardNumber(t))}
                placeholder="1234 5678 9012 3456"
                keyboardType="number-pad"
                maxLength={19}
              />
              <TextField
                label="Name on card"
                required
                value={nameOnCard}
                onChangeText={setNameOnCard}
                placeholder="Mary Okafor"
                autoCapitalize="words"
              />

              <View style={styles.row}>
                <View style={styles.flexHalf}>
                  <TextField
                    label="Expiry"
                    required
                    value={expiry}
                    onChangeText={(t) => setExpiry(formatExpiry(t))}
                    placeholder="MM/YY"
                    keyboardType="number-pad"
                    maxLength={5}
                  />
                </View>
                <View style={styles.flexHalf}>
                  <TextField
                    label="CVV"
                    required
                    value={cvv}
                    onChangeText={(t) =>
                      setCvv(t.replace(/\D/g, "").slice(0, 3))
                    }
                    placeholder="123"
                    keyboardType="number-pad"
                    maxLength={3}
                  />
                </View>
              </View>

              <TextField
                label="Billing address"
                required
                value={billingAddress}
                onChangeText={setBillingAddress}
                placeholder="12 Rumuola Road, Port Harcourt"
              />

              <PrimaryButton
                label="Add card"
                onPress={submit}
                disabled={!canSubmit}
              />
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
    backgroundColor: "rgba(0,0,0,0.4)",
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
    padding: Spacing.xl,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
    maxHeight: "92%",
    flexShrink: 1,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#ddd",
    alignSelf: "center",
    marginBottom: Spacing.sm,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 22,
    color: Colors.black,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.mutedText,
  },
  form: {
    gap: Spacing.md,
    paddingTop: Spacing.sm,
  },
  row: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  flexHalf: {
    flex: 1,
  },
});
