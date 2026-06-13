import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  getMySubscription,
  subscribeToPlan,
  type DriverSubscription,
} from "@shedrives/api";
import { ScreenHeader } from "@shedrives/ui/components/shared/screen-header";
import { useToast } from "@shedrives/ui/components/shared/toast";
import { PrimaryButton } from "@shedrives/ui/components/ui/primary-button";
import { Colors, Fonts, Radius, Spacing } from "@shedrives/ui/constants/theme";

import { CancelSubscriptionModal } from "@/components/subscriptions/cancel-modal";
import { ConfirmSubscribeModal } from "@/components/subscriptions/confirm-subscribe-modal";
import { plans, type SubscriptionPlan } from "@/data/subscriptions";

function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString("en-NG")}`;
}

function intervalLabel(interval: "weekly" | "monthly"): string {
  return interval === "weekly" ? "week" : "month";
}

function formatRenewalDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-NG", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default function SubscriptionsScreen() {
  const { show } = useToast();
  const [expandedId, setExpandedId] = useState<SubscriptionPlan["id"] | null>(
    null,
  );
  const [showCancelModal, setShowCancelModal] = useState(false);

  // Real subscription state from the backend. `null` = never subscribed.
  const [subscription, setSubscription] = useState<DriverSubscription | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  // The plan awaiting payment confirmation (drives the confirm modal).
  const [pendingPlan, setPendingPlan] = useState<SubscriptionPlan | null>(null);
  const [subscribing, setSubscribing] = useState(false);

  const loadSubscription = useCallback(() => {
    let active = true;
    getMySubscription()
      .then((sub) => {
        if (active) setSubscription(sub);
      })
      .catch(() => {
        if (active) setSubscription(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Reload every time the tab regains focus (e.g. after cancelling).
  useFocusEffect(loadSubscription);

  const isActive = subscription?.status === "active";
  const currentPlan = isActive
    ? plans.find((p) => p.id === subscription?.plan) ?? null
    : null;

  const toggleExpand = (id: SubscriptionPlan["id"]) => {
    Haptics.selectionAsync();
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const handlePlanAction = (plan: SubscriptionPlan) => {
    Haptics.selectionAsync();
    setPendingPlan(plan);
  };

  const confirmSubscribe = useCallback(async () => {
    if (!pendingPlan) return;
    setSubscribing(true);
    try {
      const sub = await subscribeToPlan(pendingPlan.id);
      setSubscription(sub);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setPendingPlan(null);
      setExpandedId(null);
      show({ message: `${pendingPlan.name} plan is now active.`, tone: "success" });
    } catch {
      show({ message: "Could not complete your subscription. Try again.", tone: "error" });
    } finally {
      setSubscribing(false);
    }
  }, [pendingPlan, show]);

  // "Renew" when re-subscribing to the same active plan, otherwise "Switch".
  const pendingActionLabel = pendingPlan
    ? isActive && pendingPlan.id === subscription?.plan
      ? "Renew plan"
      : isActive
        ? `Switch to ${pendingPlan.name}`
        : "Confirm subscription"
    : "";

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <SafeAreaView edges={["top"]}>
        <ScreenHeader title="Subscription" />
      </SafeAreaView>

      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator color={Colors.primary} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}>
          <Text style={styles.intro}>
            Your subscription gives you full access to SheDrives. You keep 100% of
            your ride earnings.
          </Text>

          {isActive && currentPlan && subscription ? (
            <View style={styles.currentCard}>
              <View style={styles.currentStatusRow}>
                <View style={styles.statusDot} />
                <Text style={styles.statusActive}>Active</Text>
              </View>
              <Text style={styles.currentPlanName}>{currentPlan.name} Plan</Text>
              <Text style={styles.currentRenewal}>
                Next renewal on {formatRenewalDate(subscription.currentPeriodEnd)}
              </Text>
              <Text style={styles.currentPrice}>
                {formatNaira(currentPlan.price)} /{" "}
                {intervalLabel(currentPlan.interval)}
              </Text>
            </View>
          ) : null}

          <Text style={styles.sectionTitle}>Available plans</Text>

          <View style={styles.planList}>
            {plans.map((plan) => {
              const isCurrent = isActive && plan.id === subscription?.plan;
              const isExpanded = expandedId === plan.id;
              return (
                <PlanAccordion
                  key={plan.id}
                  plan={plan}
                  isCurrent={isCurrent}
                  isActiveSub={isActive}
                  isExpanded={isExpanded}
                  onToggle={() => toggleExpand(plan.id)}
                  onAction={() => handlePlanAction(plan)}
                />
              );
            })}
          </View>

          {isActive ? (
            <View style={styles.manageList}>
              <ManageRow
                icon="card-outline"
                label="Manage payment method"
                onPress={() => router.push("/manage-payment")}
              />
              <ManageRow
                icon="receipt-outline"
                label="Billing history"
                onPress={() => router.push("/billing-history")}
              />
              <ManageRow
                icon="close-circle-outline"
                label="Cancel subscription"
                danger
                onPress={() => setShowCancelModal(true)}
              />
            </View>
          ) : null}
        </ScrollView>
      )}

      <ConfirmSubscribeModal
        visible={pendingPlan !== null}
        planName={pendingPlan?.name ?? ""}
        amount={pendingPlan?.price ?? 0}
        interval={pendingPlan?.interval ?? "monthly"}
        actionLabel={pendingActionLabel}
        loading={subscribing}
        onClose={() => setPendingPlan(null)}
        onConfirm={confirmSubscribe}
      />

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

type PlanAccordionProps = {
  plan: SubscriptionPlan;
  isCurrent: boolean;
  isActiveSub: boolean;
  isExpanded: boolean;
  onToggle: () => void;
  onAction: () => void;
};

function PlanAccordion({
  plan,
  isCurrent,
  isActiveSub,
  isExpanded,
  onToggle,
  onAction,
}: PlanAccordionProps) {
  const actionLabel = isCurrent
    ? "Renew plan"
    : isActiveSub
      ? `Switch to ${plan.name}`
      : "Subscribe";

  return (
    <View style={[styles.planCard, isExpanded && styles.planCardExpanded]}>
      <Pressable style={styles.planHeader} onPress={onToggle}>
        <View style={styles.planHeaderLeft}>
          <Text style={styles.planName}>{plan.name}</Text>
          {isCurrent ? (
            <View style={styles.currentBadge}>
              <Ionicons
                name={"checkmark-outline"}
                size={12}
                color={Colors.white}
              />
            </View>
          ) : null}
          {plan.popular && !isCurrent ? (
            <View style={styles.popularBadge}>
              <Text style={styles.popularBadgeText}>BEST VALUE</Text>
            </View>
          ) : null}
        </View>
        <View style={styles.planHeaderRight}>
          <Text style={styles.planPrice}>
            {formatNaira(plan.price)}
            <Text style={styles.planInterval}>
              /{intervalLabel(plan.interval)}
            </Text>
          </Text>
          <Ionicons
            name={isExpanded ? "chevron-up" : "chevron-down"}
            size={18}
            color={Colors.mutedText}
          />
        </View>
      </Pressable>

      {isExpanded ? (
        <View style={styles.planBody}>
          <View style={styles.featureList}>
            {plan.features.map((feature, i) => (
              <View key={i} style={styles.featureRow}>
                <Ionicons
                  name="checkmark-circle"
                  size={16}
                  color={Colors.primary}
                />
                <Text style={styles.featureText}>{feature}</Text>
              </View>
            ))}
          </View>
          <PrimaryButton
            label={actionLabel}
            onPress={onAction}
            variant={isCurrent ? "secondary" : "primary"}
          />
        </View>
      ) : null}
    </View>
  );
}

type ManageRowProps = {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  danger?: boolean;
  onPress: () => void;
};

function ManageRow({ icon, label, danger, onPress }: ManageRowProps) {
  return (
    <Pressable style={styles.manageRow} onPress={onPress}>
      <View style={styles.manageIcon}>
        <Ionicons
          name={icon}
          size={18}
          color={danger ? Colors.danger : Colors.black}
        />
      </View>
      <Text style={[styles.manageLabel, danger && { color: Colors.danger }]}>
        {label}
      </Text>
      <Ionicons name="chevron-forward" size={16} color={Colors.mutedText} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  loader: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
    gap: Spacing.lg,
  },
  intro: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: Colors.mutedText,
  },

  // Current active card
  currentCard: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    gap: 4,
    overflow: "hidden",
  },
  currentStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: Spacing.sm,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#3dd87a",
  },
  statusActive: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    color: Colors.white,
    letterSpacing: 0.5,
  },
  currentPlanName: {
    fontFamily: Fonts.extraBold,
    fontSize: 22,
    color: Colors.white,
  },
  currentRenewal: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: "rgba(255, 255, 255, 0.7)",
    marginBottom: Spacing.sm,
  },
  currentPrice: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.white,
  },

  // Section
  sectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.darkGray,
    marginTop: Spacing.sm,
  },
  planList: {
    gap: Spacing.sm,
  },

  // Plan accordion
  planCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: "#eee",
    overflow: "hidden",
  },
  planCardExpanded: {
    borderColor: Colors.primary,
  },
  planHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  planHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  planHeaderRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  planName: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.black,
  },
  currentBadge: {
    backgroundColor: "#1f1b1d",
    padding: Spacing.xs,
    borderRadius: Radius.pill,
  },
  currentBadgeText: {
    fontFamily: Fonts.bold,
    fontSize: 9,
    color: Colors.white,
    letterSpacing: 0.6,
  },
  popularBadge: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  popularBadgeText: {
    fontFamily: Fonts.bold,
    fontSize: 9,
    color: Colors.white,
    letterSpacing: 0.6,
  },
  planPrice: {
    fontFamily: Fonts.extraBold,
    fontSize: 16,
    color: Colors.black,
  },
  planInterval: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
  },
  planBody: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
    gap: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: "#f4ecf0",
  },
  featureList: {
    gap: 8,
    paddingTop: Spacing.md,
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  featureText: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.darkGray,
  },

  // Manage list
  manageList: {
    marginTop: Spacing.md,
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: "#f0e6eb",
    overflow: "hidden",
  },
  manageRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: "#f4ecf0",
  },
  manageIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.pillBackground,
    alignItems: "center",
    justifyContent: "center",
  },
  manageLabel: {
    flex: 1,
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
  },
});
