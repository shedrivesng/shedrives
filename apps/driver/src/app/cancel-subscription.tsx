import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { cancelMySubscription } from "@shedrives/api";
import { ScreenHeader } from "@shedrives/ui/components/shared/screen-header";
import { useToast } from "@shedrives/ui/components/shared/toast";
import { Colors, Fonts, Radius, Spacing } from "@shedrives/ui/constants/theme";

type CancellationReason =
  | "monthly-sub"
  | "weekly-sub"
  | "features"
  | "performance"
  | "switching"
  | "other";

const CANCELLATION_REASONS: { id: CancellationReason; label: string }[] = [
    { id: "weekly-sub", label: "Weekly subscription is too high" },
  { id: "monthly-sub", label: "Monthly subscription is too high" },
  { id: "features", label: "Missing features I need" },
  { id: "performance", label: "Poor performance or reliability" },
  { id: "switching", label: "Switching to another service" },
  { id: "other", label: "Other reason" },
];

export default function CancelSubscriptionSurvey() {
  const { show } = useToast();
  const [selectedReason, setSelectedReason] =
    useState<CancellationReason | null>(null);
  const [otherReason, setOtherReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleCancel = useCallback(async () => {
    if (submitting) return;
    const label =
      CANCELLATION_REASONS.find((r) => r.id === selectedReason)?.label ?? "";
    const reason =
      selectedReason === "other" ? otherReason.trim() : label;

    setSubmitting(true);
    try {
      await cancelMySubscription(reason || undefined);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      show({
        message: "Subscription cancelled. You keep access until your current period ends.",
        tone: "success",
      });
      router.replace("/(tabs)/subscriptions");
    } catch {
      show({ message: "Could not cancel right now. Please try again.", tone: "error" });
      setSubmitting(false);
    }
  }, [selectedReason, otherReason, submitting, show]);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <SafeAreaView edges={["top"]}>
        <ScreenHeader
          title="Cancel Subscription"
          onBack={() => router.back()}
        />
      </SafeAreaView>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.flex}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Text style={styles.question}>
              We hate to see you go. Why are you leaving?
            </Text>
            <Text style={styles.subtitle}>
              Help us improve. Your feedback helps us understand how to serve
              drivers better.
            </Text>
          </View>

          <View style={styles.options}>
            {CANCELLATION_REASONS.map((reason) => (
              <Pressable
                key={reason.id}
                style={styles.optionRow}
                onPress={() => {
                  Haptics.selectionAsync();
                  setSelectedReason(reason.id);
                }}>
                <View
                  style={[
                    styles.radio,
                    selectedReason === reason.id && styles.radioSelected,
                  ]}>
                  {selectedReason === reason.id && (
                    <View style={styles.radioDot} />
                  )}
                </View>
                <Text style={styles.optionLabel}>{reason.label}</Text>
              </Pressable>
            ))}
            {selectedReason === "other" && (
              <View style={styles.otherReasonContainer}>
                <Text style={styles.otherReasonLabel}>Tell us more</Text>
                <TextInput
                  value={otherReason}
                  onChangeText={setOtherReason}
                  placeholder="Please tell us why you're cancelling..."
                  placeholderTextColor={Colors.mutedText}
                  multiline
                  textAlignVertical="top"
                  style={styles.otherReasonInput}
                />
              </View>
            )}
          </View>

          <View style={styles.buttonContainer}>
            <Pressable
              style={[
                styles.cancelBtn,
                (!selectedReason ||
                  (selectedReason === "other" && !otherReason.trim()) ||
                  submitting) &&
                  styles.cancelBtnDisabled,
              ]}
              onPress={handleCancel}
              disabled={
                !selectedReason ||
                (selectedReason === "other" && !otherReason.trim()) ||
                submitting
              }>
              {submitting ? (
                <ActivityIndicator size="small" color={Colors.white} />
              ) : (
                <Text style={styles.cancelBtnText}>Cancel Subscription</Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
    paddingTop: Spacing.md,
  },
  header: {
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  question: {
    fontFamily: Fonts.medium,
    fontSize: 20,
    color: Colors.black,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.mutedText,
  },
  options: {
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  otherReasonContainer: {
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },

  otherReasonLabel: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.black,
  },

  otherReasonInput: {
    minHeight: 120,

    borderWidth: 1,
    borderColor: "#f0e6eb",
    borderRadius: 12,

    padding: Spacing.md,

    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.black,

    backgroundColor: Colors.white,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: "#f0e6eb",
    borderRadius: 12,
    backgroundColor: Colors.white,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.mutedText,
    alignItems: "center",
    justifyContent: "center",
  },
  radioSelected: {
    borderColor: Colors.primary,
  },
  radioDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
  },
  optionLabel: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.black,
  },
  buttonContainer: {
    gap: Spacing.md,
  },
  cancelBtn: {
    backgroundColor: Colors.danger,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.xl,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnDisabled: {
    backgroundColor: "#ccc",
  },
  cancelBtnText: {
    fontFamily: Fonts.extraBold,
    fontSize: 16,
    color: Colors.white,
  },
});
