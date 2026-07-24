import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useMemo } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";

import { Colors, Fonts, Radius, Spacing } from "@shedrives/ui/constants/theme";

import { PlanCard } from "@/components/subscriptions/plan-card";
import { plans, type SubscriptionPlan } from "@/data/subscriptions";

type Props = {
  refreshing: boolean;
  onRefresh: () => void;
  subscribingId: SubscriptionPlan["id"] | null;
  onSubscribe: (plan: SubscriptionPlan) => void;
  pendingStatus?: boolean;
  /**
   * The plan the driver is already on. Marks its card as current and lifts it
   * to the top of the list — only Manage passes this, so the signed-out picker
   * keeps the catalogue in its designed daily → weekly → monthly order.
   */
  currentPlanId?: SubscriptionPlan["id"] | null;
  /** Extra actions pinned below the plan list (Manage adds billing rows here). */
  footer?: React.ReactNode;
};

/**
 * The subscribe screen: hero and the plan catalogue. Shared so the Subscription
 * tab (no active plan) and Manage subscription render exactly the same picker —
 * Manage just hangs its billing actions off `footer`.
 */
export function PlanPicker({
  refreshing,
  onRefresh,
  subscribingId,
  onSubscribe,
  pendingStatus,
  currentPlanId,
  footer,
}: Props) {
  const ordered = useMemo(() => {
    const current = plans.find((p) => p.id === currentPlanId);
    return current ? [current, ...plans.filter((p) => p.id !== currentPlanId)] : plans;
  }, [currentPlanId]);

  return (
    <ScrollView
      contentContainerStyle={styles.scroll}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
      }>
      {/* Hero banner */}
      <View style={styles.heroBanner}>
        <View style={styles.heroContent}>
          <View style={styles.heroBadge}>
            <View style={styles.heroBadgeDot} />
            <Text style={styles.heroBadgeText}>SHEDRIVES PRO</Text>
          </View>
          <Text style={styles.heroTitle}>Drive Without{"\n"}Limits</Text>
          <Text style={styles.heroSubtitle}>
            Subscribe to unlock ride requests and start earning with SheDrives.
          </Text>
        </View>
        <Image
          source={require("@/assets/images/shedrives-subguy.png")}
          style={styles.heroIllustration}
          contentFit="contain"
        />
      </View>

      {pendingStatus && (
        <View style={styles.pendingBanner}>
          <Ionicons name="time-outline" size={18} color={Colors.primary} />
          <Text style={styles.pendingBannerText}>
            Your Direct Debit is being set up. Your plan activates once the first payment clears.
          </Text>
        </View>
      )}

      {/* Section heading */}
      <Text style={styles.choosePlanLabel}>CHOOSE YOUR PLAN</Text>

      {/* Plan cards */}
      {ordered.map((plan) => (
        <PlanCard
          key={plan.id}
          plan={plan}
          loading={subscribingId === plan.id}
          disabled={subscribingId !== null && subscribingId !== plan.id}
          current={currentPlanId === plan.id}
          onPress={() => onSubscribe(plan)}
        />
      ))}

      <Text style={styles.disclaimer}>
        Payments are processed securely via Paystack. You can cancel anytime from your subscription
        settings.
      </Text>

      {footer}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingBottom: 40,
    gap: Spacing.lg,
  },

  // Hero banner
  heroBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fce4ef",
    marginHorizontal: Spacing.xl,
    marginTop: Spacing.lg,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    overflow: "hidden",
    minHeight: 140,
  },
  heroContent: {
    flex: 1,
    gap: 6,
  },
  heroBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: 2,
  },
  heroBadgeDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: Colors.primary,
  },
  heroBadgeText: {
    fontFamily: Fonts.bold,
    fontSize: 11,
    color: Colors.primary,
    letterSpacing: 0.8,
  },
  heroTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 26,
    color: "#1a0010",
    lineHeight: 32,
  },
  heroSubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: "#5a2040",
    lineHeight: 19,
  },
  // Sized to the artwork's own 173×154 ratio so `contain` leaves no dead space.
  heroIllustration: {
    width: 96,
    height: 86,
  },

  // Pending banner
  pendingBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.sm,
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.lg,
    marginHorizontal: Spacing.xl,
    padding: Spacing.lg,
  },
  pendingBannerText: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.darkGray,
    lineHeight: 19,
  },

  // Section label
  choosePlanLabel: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: "#999",
    letterSpacing: 1.2,
    paddingHorizontal: Spacing.xl,
    marginTop: Spacing.xs,
  },

  // Disclaimer
  disclaimer: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
    textAlign: "center",
    paddingHorizontal: Spacing.xxl,
    lineHeight: 18,
  },
});
