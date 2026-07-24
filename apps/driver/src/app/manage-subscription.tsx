import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getMySubscription, type DriverSubscription } from "@shedrives/api";
import { ScreenHeader } from "@shedrives/ui/components/shared/screen-header";
import { Colors, Fonts, Radius, Shadows, Spacing } from "@shedrives/ui/constants/theme";
import { usePullRefresh } from "@shedrives/ui/lib/use-pull-refresh";

import { CancelSubscriptionModal } from "@/components/subscriptions/cancel-modal";
import { PayMethodModal } from "@/components/subscriptions/pay-method-modal";
import { PlanPicker } from "@/components/subscriptions/plan-picker";
import { useSubscribeFlow } from "@/lib/use-subscribe-flow";

export default function ManageSubscriptionScreen() {
  const [subscription, setSubscription] = useState<DriverSubscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCancelModal, setShowCancelModal] = useState(false);

  const reload = useCallback(async () => {
    try {
      const sub = await getMySubscription();
      setSubscription(sub);
    } catch {
      setSubscription(null);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      reload().finally(() => {
        if (active) setLoading(false);
      });
      return () => {
        active = false;
      };
    }, [reload]),
  );

  const { refreshing, onRefresh } = usePullRefresh(reload);
  const { subscribingId, pendingPlan, requestSubscribe, cancelPending, confirmPending } =
    useSubscribeFlow(setSubscription);

  const isActive = subscription?.status === "active";
  const willNotRenew = isActive && subscription?.autoRenew === false;

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <SafeAreaView edges={["top"]}>
        <ScreenHeader title="Subscription" onBack={() => router.back()} />
      </SafeAreaView>

      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator color={Colors.primary} />
        </View>
      ) : (
        <PlanPicker
          refreshing={refreshing}
          onRefresh={onRefresh}
          subscribingId={subscribingId}
          onSubscribe={requestSubscribe}
          pendingStatus={subscription?.status === "pending"}
          currentPlanId={isActive ? subscription?.plan : null}
          footer={
            <View style={styles.actions}>
              <ActionRow
                icon="card-outline"
                label="Payment method"
                onPress={() => router.push("/manage-payment")}
              />
              <ActionRow
                icon="receipt-outline"
                label="Billing history"
                onPress={() => router.push("/billing-history")}
              />
              {/* Already cancelled subs keep their paid time, so there's nothing
                  left to cancel — say so rather than silently dropping the row
                  and leaving the group looking like it's missing an action. */}
              {isActive &&
                (willNotRenew ? (
                  <View style={styles.actionRow}>
                    <View style={styles.actionIcon}>
                      <Ionicons name="time-outline" size={18} color={Colors.warning} />
                    </View>
                    <Text style={styles.actionNote}>
                      Cancelled — access until{" "}
                      {new Date(subscription.currentPeriodEnd).toLocaleDateString("en-NG", {
                        day: "numeric",
                        month: "short",
                      })}
                    </Text>
                  </View>
                ) : (
                  <ActionRow
                    icon="close-circle-outline"
                    label="Cancel subscription"
                    danger
                    onPress={() => setShowCancelModal(true)}
                  />
                ))}
            </View>
          }
        />
      )}

      <PayMethodModal plan={pendingPlan} onClose={cancelPending} onSelect={confirmPending} />

      <CancelSubscriptionModal
        visible={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        onAgree={() => {
          setShowCancelModal(false);
          router.push("/cancel-subscription");
        }}
      />
    </View>
  );
}

type ActionRowProps = {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  danger?: boolean;
  onPress: () => void;
};

function ActionRow({ icon, label, danger, onPress }: ActionRowProps) {
  return (
    <Pressable style={styles.actionRow} onPress={onPress}>
      <View style={styles.actionIcon}>
        <Ionicons name={icon} size={18} color={danger ? Colors.danger : Colors.iconMuted} />
      </View>
      <Text style={[styles.actionLabel, danger && { color: Colors.danger }]}>{label}</Text>
      <Ionicons name="chevron-forward" size={16} color={Colors.mutedText} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#f7f7f8",
  },
  loader: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  actions: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    overflow: "hidden",
    marginHorizontal: Spacing.xl,
    ...Shadows.card,
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: "#f4ecf0",
  },
  actionIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.lightGray,
    alignItems: "center",
    justifyContent: "center",
  },
  actionLabel: {
    flex: 1,
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
  },
  actionNote: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.mutedText,
  },
});
