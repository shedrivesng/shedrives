import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as Linking from "expo-linking";
import { router, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  getMySubscription,
  initializeSubscription,
  verifySubscription,
  type DriverSubscription,
  type PaymentMethod,
} from "@shedrives/api";
import { ScreenHeader } from "@shedrives/ui/components/shared/screen-header";
import { useToast } from "@shedrives/ui/components/shared/toast";
import { PrimaryButton } from "@shedrives/ui/components/ui/primary-button";
import { Colors, Fonts, Radius, Shadows, Spacing } from "@shedrives/ui/constants/theme";
import { usePullRefresh } from "@shedrives/ui/lib/use-pull-refresh";

import { CancelSubscriptionModal } from "@/components/subscriptions/cancel-modal";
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

// Everything every plan unlocks — shown as a colourful grid so the screen reads
// as a value proposition, not a flat price list.
const FEATURES: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
}[] = [
  { icon: "car-sport", label: "Full access to the Driver App" },
  { icon: "wallet", label: "100% ride earnings" },
  { icon: "sparkles", label: "Priority support" },
  { icon: "stats-chart", label: "Real-time earnings analytics" },
  { icon: "shield-checkmark", label: "Safety-verified drivers" },
];

export default function SubscriptionsScreen() {
  const { show } = useToast();
  const [expandedId, setExpandedId] = useState<SubscriptionPlan["id"] | null>(
    null,
  );
  const [showCancelModal, setShowCancelModal] = useState(false);
  // How the driver wants to pay: a card (instant) or a bank Direct Debit mandate.
  const [payMethod, setPayMethod] = useState<PaymentMethod>("card");

  // Real subscription state from the backend. `null` = never subscribed.
  const [subscription, setSubscription] = useState<DriverSubscription | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  // The plan whose checkout is currently in flight (drives the button spinner).
  const [subscribingId, setSubscribingId] = useState<SubscriptionPlan["id"] | null>(
    null,
  );

  const reload = useCallback(async () => {
    try {
      const sub = await getMySubscription();
      setSubscription(sub);
    } catch {
      setSubscription(null);
    }
  }, []);

  // Reload every time the tab regains focus (e.g. after cancelling).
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

  const isActive = subscription?.status === "active";
  // Soft-cancelled: still active (keeps access) but auto-renew is off, so it
  // ends at currentPeriodEnd instead of renewing.
  const willNotRenew = isActive && subscription?.autoRenew === false;
  const currentPlan = isActive
    ? plans.find((p) => p.id === subscription?.plan) ?? null
    : null;

  const toggleExpand = (id: SubscriptionPlan["id"]) => {
    Haptics.selectionAsync();
    setExpandedId((prev) => (prev === id ? null : id));
  };

  // Tapping a plan's button fires Paystack checkout directly — no confirm step.
  const handlePlanAction = useCallback(
    async (plan: SubscriptionPlan) => {
      Haptics.selectionAsync();
      setSubscribingId(plan.id);
      try {
        // 1. Start a Paystack checkout (priced server-side) and get its URL.
        const callbackUrl = Linking.createURL("paystack-callback");
        const { authorizationUrl, reference } = await initializeSubscription(
          plan.id,
          callbackUrl,
          payMethod,
        );

        // 2. Open Paystack's hosted checkout. On iOS this is a sheet over the
        //    app. Paystack can't redirect to a custom app scheme, so the sheet
        //    won't auto-close — the driver taps "Done"/"Cancel" to dismiss it.
        //    We therefore ignore the result type entirely and always try to
        //    confirm afterwards, because the charge may have succeeded.
        await WebBrowser.openAuthSessionAsync(authorizationUrl, callbackUrl);

        // 3. Confirm the charge. verifySubscription is authoritative (it asks
        //    Paystack for the real status), and Paystack's webhook also
        //    activates the sub server-side as a backstop — so if verify is
        //    momentarily flaky we poll the backend a few times before giving up.
        let sub = await verifySubscription(reference).catch(() => null);
        for (
          let i = 0;
          (!sub || (sub.status !== "active" && sub.status !== "pending")) && i < 3;
          i++
        ) {
          await new Promise((r) => setTimeout(r, 1500));
          sub = await getMySubscription().catch(() => null);
        }
        if (sub && sub.status === "active") {
          setSubscription(sub);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setExpandedId(null);
          show({ message: `${plan.name} plan is now active.`, tone: "success" });
        } else if (sub && sub.status === "pending") {
          // Direct Debit mandate set up but the first debit hasn't cleared yet.
          setSubscription(sub);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setExpandedId(null);
          show({
            message:
              "Direct Debit set up. Your plan activates once the first payment clears (this can take a few hours).",
            tone: "success",
          });
        } else {
          show({ message: "Payment wasn't completed. You haven't been charged.", tone: "error" });
        }
      } catch (e) {
        const detail =
          e instanceof Error && e.message
            ? e.message
            : "Could not complete your subscription. Try again.";
        show({ message: detail, tone: "error" });
      } finally {
        setSubscribingId(null);
      }
    },
    [show, payMethod],
  );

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
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
          }>
          <Text style={styles.intro}>
            Your subscription gives you full access to SheDrives. You keep 100% of
            your ride earnings.
          </Text>

          {subscription?.status === "pending" ? (
            <View style={styles.pendingCard}>
              <Ionicons name="time-outline" size={20} color={Colors.primary} />
              <View style={styles.pendingBody}>
                <Text style={styles.pendingTitle}>Direct Debit activating</Text>
                <Text style={styles.pendingText}>
                  Your bank mandate is being set up. Your plan activates once the
                  first payment clears — this can take a few hours.
                </Text>
              </View>
            </View>
          ) : null}

          {isActive && currentPlan && subscription ? (
            <View style={styles.currentCard}>
              <View style={styles.currentStatusRow}>
                <View style={[styles.statusDot, willNotRenew && styles.statusDotEnding]} />
                <Text style={styles.statusActive}>
                  {willNotRenew ? "CANCELLED" : "Active"}
                </Text>
              </View>
              <Text style={styles.currentPlanName}>{currentPlan.name} Plan</Text>
              <Text style={styles.currentRenewal}>
                {willNotRenew
                  ? `Access until ${formatRenewalDate(subscription.currentPeriodEnd)}`
                  : `Next renewal on ${formatRenewalDate(subscription.currentPeriodEnd)}`}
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
                  loading={subscribingId === plan.id}
                  method={payMethod}
                  onMethodChange={setPayMethod}
                />
              );
            })}
          </View>

          <View style={styles.featuresCard}>
            <Text style={styles.featuresTitle}>All SheDrives features</Text>
            <View style={styles.featuresGrid}>
              {FEATURES.map((feature) => (
                <View key={feature.label} style={styles.featureCell}>
                  <View style={styles.featureIcon}>
                    <Ionicons
                      name={feature.icon}
                      size={18}
                      color={Colors.primary}
                    />
                  </View>
                  <Text style={styles.featureCellText}>{feature.label}</Text>
                </View>
              ))}
            </View>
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
              {!willNotRenew ? (
                <ManageRow
                  icon="close-circle-outline"
                  label="Cancel subscription"
                  danger
                  onPress={() => setShowCancelModal(true)}
                />
              ) : null}
            </View>
          ) : null}
        </ScrollView>
      )}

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
  loading: boolean;
  method: PaymentMethod;
  onMethodChange: (m: PaymentMethod) => void;
};

const PAY_METHODS: { id: PaymentMethod; label: string; icon: React.ComponentProps<typeof Ionicons>["name"] }[] = [
  { id: "card", label: "Card", icon: "card-outline" },
  { id: "direct_debit", label: "Bank account", icon: "business-outline" },
];

function PlanAccordion({
  plan,
  isCurrent,
  isActiveSub,
  isExpanded,
  onToggle,
  onAction,
  loading,
  method,
  onMethodChange,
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
          <View style={styles.methodRow}>
            {PAY_METHODS.map((m) => {
              const selected = method === m.id;
              return (
                <Pressable
                  key={m.id}
                  onPress={() => {
                    Haptics.selectionAsync();
                    onMethodChange(m.id);
                  }}
                  style={[styles.methodPill, selected && styles.methodPillActive]}>
                  <Ionicons
                    name={m.icon}
                    size={16}
                    color={selected ? Colors.primary : Colors.mutedText}
                  />
                  <Text
                    style={[
                      styles.methodLabel,
                      selected && styles.methodLabelActive,
                    ]}>
                    {m.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <PrimaryButton
            label={actionLabel}
            onPress={onAction}
            loading={loading}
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
    ...Shadows.card,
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
  statusDotEnding: {
    backgroundColor: "#f5a623",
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

  // Pending Direct Debit banner
  pendingCard: {
    flexDirection: "row",
    gap: Spacing.md,
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
  },
  pendingBody: {
    flex: 1,
    gap: 4,
  },
  pendingTitle: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  pendingText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.mutedText,
  },

  // Payment-method picker
  methodRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  methodPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: "#eee",
    backgroundColor: Colors.white,
  },
  methodPillActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.pillBackground,
  },
  methodLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.mutedText,
  },
  methodLabelActive: {
    color: Colors.primary,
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
    borderColor: Colors.cardBorder,
    overflow: "hidden",
    // A touch more lift than the soft default so the cards clearly read as
    // raised tiles rather than flat outlines.
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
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
    fontFamily: Fonts.medium,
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
    fontFamily: Fonts.medium,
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

  // "All SheDrives features" value-prop card
  featuresCard: {
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    gap: Spacing.lg,
  },
  featuresTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 17,
    color: Colors.black,
  },
  featuresGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: Spacing.lg,
  },
  featureCell: {
    width: "50%",
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingRight: Spacing.sm,
  },
  featureIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.white,
    alignItems: "center",
    justifyContent: "center",
    ...Shadows.card,
  },
  featureCellText: {
    flex: 1,
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.darkGray,
  },

  // Manage list
  manageList: {
    marginTop: Spacing.md,
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    overflow: "hidden",
    ...Shadows.card,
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
