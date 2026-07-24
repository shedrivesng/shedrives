import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import type { PaymentMethod } from "@shedrives/api";
import { Colors, Fonts, Radius, Spacing } from "@shedrives/ui/constants/theme";

import { formatNaira } from "@/components/subscriptions/plan-card";
import type { SubscriptionPlan } from "@/data/subscriptions";

const OPTIONS: {
  id: PaymentMethod;
  label: string;
  detail: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
}[] = [
  {
    id: "card",
    label: "Card",
    detail: "Pay now. We'll save it for renewals.",
    icon: "card-outline",
  },
  {
    id: "direct_debit",
    label: "Bank account",
    detail: "Set up a Direct Debit from your bank.",
    icon: "business-outline",
  },
];

type Props = {
  /** The plan awaiting a payment method — null keeps the modal closed. */
  plan: SubscriptionPlan | null;
  onClose: () => void;
  onSelect: (method: PaymentMethod) => void;
};

/**
 * Asked after a plan is chosen rather than before it. Drivers were picking a
 * payment method up-front with nothing to apply it to, which read as an extra
 * unexplained step; here it's the natural second half of "Choose Plan".
 */
export function PayMethodModal({ plan, onClose, onSelect }: Props) {
  return (
    <Modal visible={plan !== null} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.modal} onPress={() => {}}>
          <Text style={styles.title}>How would you like to pay?</Text>
          {plan && (
            <Text style={styles.subtitle}>
              {plan.name} · {formatNaira(plan.price)} {plan.rateSuffix}
            </Text>
          )}

          <View style={styles.options}>
            {OPTIONS.map((o) => (
              <Pressable
                key={o.id}
                onPress={() => {
                  Haptics.selectionAsync();
                  onSelect(o.id);
                }}
                style={({ pressed }) => [styles.option, pressed && styles.optionPressed]}>
                <View style={styles.optionIcon}>
                  <Ionicons name={o.icon} size={20} color={Colors.primary} />
                </View>
                <View style={styles.optionBody}>
                  <Text style={styles.optionLabel}>{o.label}</Text>
                  <Text style={styles.optionDetail}>{o.detail}</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={Colors.mutedText} />
              </Pressable>
            ))}
          </View>

          <Pressable style={styles.cancelBtn} onPress={onClose}>
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </Pressable>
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
    maxWidth: 360,
    gap: Spacing.xs,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 18,
    color: Colors.black,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
  },

  options: {
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: "#ececec",
    backgroundColor: Colors.white,
  },
  optionPressed: {
    borderColor: Colors.primary,
    backgroundColor: Colors.pillBackground,
  },
  optionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.pillBackground,
    alignItems: "center",
    justifyContent: "center",
  },
  optionBody: {
    flex: 1,
    gap: 2,
  },
  optionLabel: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  optionDetail: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 17,
    color: Colors.mutedText,
  },

  cancelBtn: {
    marginTop: Spacing.md,
    paddingVertical: Spacing.md,
    alignItems: "center",
  },
  cancelBtnText: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.mutedText,
  },
});
