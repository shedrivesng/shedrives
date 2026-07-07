import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as Linking from "expo-linking";
import { router, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useEffect, useState } from "react";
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

// Everything every plan unlocks — shown as a clean two-column list so the screen
// reads as a value proposition, not a flat price tag.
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

const PAY_METHODS: {
  id: PaymentMethod;
  label: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
}[] = [
  { id: "card", label: "Card", icon: "card-outline" },
  { id: "direct_debit", label: "Bank account", icon: "business-outline" },
];

export default function SubscriptionsScreen() {
  const { show } = useToast();
  const [showCancelModal, setShowCancelModal] = useState(false);
  // How the driver wants to pay: a card (instant) or a bank Direct Debit mandate.
  const [payMethod, setPayMethod] = useState<PaymentMethod>("card");
  // The plan the driver has selected to subscribe to / switch to. Defaults to the
  // best-value plan, then snaps to their current plan once an active sub loads.
  const [selectedId, setSelectedId] = useState<SubscriptionPlan["id"]>(
    plans.find((p) => p.popular)?.id ?? plans[0].id,
  );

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

  // When an active sub loads, preselect the driver's current plan.
  useEffect(() => {
    if (isActive && subscription?.plan) {
      setSelectedId(subscription.plan as SubscriptionPlan["id"]);
    }
  }, [isActive, subscription?.plan]);

  const selectedPlan =
    plans.find((p) => p.id === selectedId) ?? currentPlan ?? plans[0];
  const selectedIsCurrent = isActive && subscription?.plan === selectedPlan.id;
  // Show the subscribe CTA unless they're already on this exact plan and it's
  // happily auto-renewing (nothing to do — they manage it from the list below).
  const showCta = !isActive || !selectedIsCurrent || !!willNotRenew;
  const ctaLabel = selectedIsCurrent
    ? "Renew plan"
    : isActive
      ? `Switch to ${selectedPlan.name}`
      : "Subscribe";

  // Tapping the CTA fires Paystack checkout directly — no extra confirm step.
  const handleSubscribe = useCallback(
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

        // 2. Open Paystack's hosted checkout. Paystack can't redirect to a custom
        //    app scheme, so the sheet won't auto-close — the driver taps Done /
        //    Cancel to dismiss it. We ignore the result type and always try to
        //    confirm afterwards, because the charge may have succeeded.
        await WebBrowser.openAuthSessionAsync(authorizationUrl, callbackUrl);

        // 3. Confirm the charge. verifySubscription is authoritative; Paystack's
        //    webhook also activates the sub server-side as a backstop — so if
        //    verify is momentarily flaky we poll the backend a few times.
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
          show({ message: `${plan.name} plan is now active.`, tone: "success" });
        } else if (sub && sub.status === "pending") {
          // Direct Debit mandate set up but the first debit hasn't cleared yet.
          setSubscription(sub);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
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
        <>
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
            }>
            <Text style={styles.intro}>
              Choose a plan for full access to SheDrives. You keep 100% of your ride
              earnings - no commission, ever.
            </Text>

            {subscription?.status === "pending" ? (
              <View style={styles.pendingCard}>
                <Ionicons name="time-outline" size={20} color={Colors.primary} />
                <View style={styles.pendingBody}>
                  <Text style={styles.pendingTitle}>Direct Debit activating</Text>
                  <Text style={styles.pendingText}>
                    Your bank mandate is being set up. Your plan activates once the
                    first payment clears - this can take a few hours.
                  </Text>
                </View>
              </View>
            ) : null}

            {isActive && currentPlan && subscription ? (
              <View style={styles.currentCard}>
                <View style={styles.currentStatusRow}>
                  <View style={[styles.statusDot, willNotRenew && styles.statusDotEnding]} />
                  <Text style={styles.statusActive}>
                    {willNotRenew ? "CANCELLED" : "ACTIVE"}
                  </Text>
                </View>
                <Text style={styles.currentPlanName}>{currentPlan.name} Plan</Text>
                <Text style={styles.currentRenewal}>
                  {willNotRenew
                    ? `Access until ${formatRenewalDate(subscription.currentPeriodEnd)}`
                    : `Next renewal on ${formatRenewalDate(subscription.currentPeriodEnd)}`}
                </Text>
                <Text style={styles.currentPrice}>
                  {formatNaira(currentPlan.price)} / {intervalLabel(currentPlan.interval)}
                </Text>
              </View>
            ) : null}

            <Text style={styles.sectionTitle}>Choose your plan</Text>
            <View style={styles.planGroupCard}>
              {plans.map((plan, i) => (
                <PlanRow
                  key={plan.id}
                  plan={plan}
                  selected={selectedPlan.id === plan.id}
                  isCurrent={isActive && subscription?.plan === plan.id}
                  showDivider={i > 0}
                  onSelect={() => {
                    Haptics.selectionAsync();
                    setSelectedId(plan.id);
                  }}
                />
              ))}
            </View>

            <View style={styles.featuresCard}>
              <Text style={styles.featuresTitle}>What every plan includes</Text>
              <View style={styles.featuresList}>
                {FEATURES.map((feature) => (
                  <View key={feature.label} style={styles.featureRow}>
                    <View style={styles.featureIcon}>
                      <Ionicons name={feature.icon} size={16} color={Colors.primary} />
                    </View>
                    <Text style={styles.featureRowText}>{feature.label}</Text>
                  </View>
                ))}
              </View>
            </View>

            {showCta ? (
              <View style={styles.methodSection}>
                <Text style={styles.methodTitle}>Pay with</Text>
                <View style={styles.methodRow}>
                  {PAY_METHODS.map((m) => {
                    const selected = payMethod === m.id;
                    return (
                      <Pressable
                        key={m.id}
                        onPress={() => {
                          Haptics.selectionAsync();
                          setPayMethod(m.id);
                        }}
                        style={[styles.methodPill, selected && styles.methodPillActive]}>
                        <Ionicons
                          name={m.icon}
                          size={16}
                          color={selected ? Colors.primary : Colors.mutedText}
                        />
                        <Text style={[styles.methodLabel, selected && styles.methodLabelActive]}>
                          {m.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}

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

          {showCta ? (
            <SafeAreaView edges={["bottom"]} style={styles.ctaBar}>
              <View style={styles.ctaInfo}>
                <Text style={styles.ctaPlan}>{selectedPlan.name}</Text>
                <Text style={styles.ctaPrice}>
                  {formatNaira(selectedPlan.price)}
                  <Text style={styles.ctaInterval}> / {intervalLabel(selectedPlan.interval)}</Text>
                </Text>
              </View>
              <View style={styles.ctaButton}>
                <PrimaryButton
                  label={ctaLabel}
                  onPress={() => handleSubscribe(selectedPlan)}
                  loading={subscribingId != null}
                  variant={selectedIsCurrent ? "secondary" : "primary"}
                />
              </View>
            </SafeAreaView>
          ) : null}
        </>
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

type PlanRowProps = {
  plan: SubscriptionPlan;
  selected: boolean;
  isCurrent: boolean;
  showDivider: boolean;
  onSelect: () => void;
};

function PlanRow({ plan, selected, isCurrent, showDivider, onSelect }: PlanRowProps) {
  return (
    <Pressable
      style={[
        styles.planRow,
        showDivider && styles.planRowDivider,
        selected && styles.planRowSelected,
      ]}
      onPress={onSelect}>
      <View style={styles.planRowLeft}>
        <View style={styles.planRowTitleRow}>
          <Text style={styles.planName}>{plan.name}</Text>
          {/* {plan.popular ? (
            <View style={styles.popularBadge}>
              <Text style={styles.popularBadgeText}>BEST</Text>
            </View>
          ) : null} */}
          {isCurrent ? (
            <View style={styles.currentBadge}>
              <Text style={styles.currentBadgeText}>CURRENT</Text>
            </View>
          ) : null}
        </View>
        <Text style={styles.planRowSub}>
          {plan.savingsLabel ?? `Billed every ${intervalLabel(plan.interval)}`}
        </Text>
      </View>
      <Text style={styles.planPrice}>
        {formatNaira(plan.price)}
        <Text style={styles.planInterval}>/{intervalLabel(plan.interval)}</Text>
      </Text>
      <View style={[styles.checkCircle, selected && styles.checkCircleActive]}>
        {selected ? <Ionicons name="checkmark" size={14} color={Colors.white} /> : null}
      </View>
    </Pressable>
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
        <Ionicons name={icon} size={18} color={danger ? Colors.danger : Colors.black} />
      </View>
      <Text style={[styles.manageLabel, danger && { color: Colors.danger }]}>{label}</Text>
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

  // Section heading
  sectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.darkGray,
  },

  // Grouped plan card (rows with a check on the selected plan)
  planGroupCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    overflow: "hidden",
    ...Shadows.card,
  },
  planRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
    backgroundColor: Colors.white,
  },
  planRowDivider: {
    borderTopWidth: 1,
    borderTopColor: "#f4ecf0",
  },
  planRowSelected: {
    backgroundColor: Colors.pillBackground,
  },
  planRowLeft: {
    flex: 1,
    gap: 3,
  },
  planRowTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  planName: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.black,
  },
  planRowSub: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.cardBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  checkCircleActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary,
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
  currentBadge: {
    backgroundColor: "#1f1b1d",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  currentBadgeText: {
    fontFamily: Fonts.bold,
    fontSize: 9,
    color: Colors.white,
    letterSpacing: 0.6,
  },
  planPrice: {
    fontFamily: Fonts.extraBold,
    fontSize: 17,
    color: Colors.black,
  },
  planInterval: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
  },

  // "What every plan includes" value-prop card
  featuresCard: {
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  featuresTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 16,
    color: Colors.black,
  },
  featuresList: {
    gap: Spacing.md,
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  featureIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.white,
    alignItems: "center",
    justifyContent: "center",
    ...Shadows.card,
  },
  featureRowText: {
    flex: 1,
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.darkGray,
  },

  // Payment-method picker
  methodSection: {
    gap: Spacing.sm,
  },
  methodTitle: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.darkGray,
  },
  methodRow: {
    flexDirection: "column",
    gap: Spacing.sm,
  },
  methodPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    gap: 6,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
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

  // Manage list
  manageList: {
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

  // Sticky bottom subscribe bar
  ctaBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    backgroundColor: Colors.white,
    borderTopWidth: 1,
    borderTopColor: "#f0e8ec",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 12,
  },
  ctaInfo: {
    gap: 2,
  },
  ctaPlan: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    color: Colors.mutedText,
  },
  ctaPrice: {
    fontFamily: Fonts.extraBold,
    fontSize: 18,
    color: Colors.black,
  },
  ctaInterval: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
  },
  ctaButton: {
    flex: 1,
  },
});
