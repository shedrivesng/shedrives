import { Ionicons } from "@expo/vector-icons";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { Colors, Fonts, Radius, Shadows, Spacing } from "@shedrives/ui/constants/theme";

import type { SubscriptionPlan } from "@/data/subscriptions";

export function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString("en-NG")}`;
}

type Props = {
  plan: SubscriptionPlan;
  loading: boolean;
  disabled: boolean;
  /** The plan the driver is already on — shown as a locked "Current plan" card. */
  current?: boolean;
  onPress: () => void;
};

export function PlanCard({ plan, loading, disabled, current, onPress }: Props) {
  const isPopular = !!plan.popular;
  const isBestValue = !!plan.bestValue;
  const hasBadge = isPopular || isBestValue;
  // Unavailable to tap: mid-checkout on another card, or already their plan.
  const inactive = disabled || current;
  // Both tinted tiers stay dark enough for white label text when muted.
  const onDark = isPopular || isBestValue;

  return (
    <View style={[styles.planCard, isPopular && styles.planCardPopular]}>
      {/* Top badge */}
      {hasBadge && (
        <View style={[styles.planBadge, isBestValue && styles.planBadgeBestValue]}>
          <Text style={[styles.planBadgeText, isBestValue && styles.planBadgeBestValueText]}>
            {isBestValue ? "BEST VALUE" : "MOST POPULAR"}
          </Text>
        </View>
      )}

      {/* Plan name + duration */}
      <View style={styles.planCardHeader}>
        <Text style={styles.planCardName}>{plan.name}</Text>
        <View style={styles.durationBadge}>
          <Text style={styles.durationBadgeText}>{plan.durationLabel}</Text>
        </View>
      </View>

      {/* Price */}
      <Text style={styles.planCardPrice}>{formatNaira(plan.price)}</Text>
      <Text style={styles.planCardTagline}>{plan.tagline}</Text>

      {/* Feature list */}
      <View style={styles.planFeatures}>
        {plan.features.map((f) => (
          <View key={f} style={styles.planFeatureRow}>
            <View style={[styles.planFeatureCheck, isPopular && styles.planFeatureCheckPopular]}>
              <Ionicons
                name="checkmark"
                size={12}
                color={isPopular ? Colors.white : Colors.primary}
              />
            </View>
            <Text style={styles.planFeatureText}>{f}</Text>
          </View>
        ))}
      </View>

      {/* CTA — each tier keeps its own colour when unavailable, just muted, so a
          disabled card still reads as the same plan rather than going generic. */}
      <Pressable
        onPress={onPress}
        disabled={loading || disabled || current}
        style={({ pressed }) => [
          styles.planCta,
          isPopular && styles.planCtaPopular,
          isBestValue && styles.planCtaBestValue,
          inactive && styles.planCtaInactive,
          inactive && isPopular && styles.planCtaPopularInactive,
          inactive && isBestValue && styles.planCtaBestValueInactive,
          pressed && styles.planCtaPressed,
        ]}>
        {loading ? (
          <ActivityIndicator color={onDark ? Colors.white : Colors.black} size="small" />
        ) : (
          <Text style={[styles.planCtaText, onDark && styles.planCtaTextOnDark]}>
            {current ? "Current plan" : "Choose Plan"}
          </Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  planCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    marginHorizontal: Spacing.xl,
    padding: Spacing.xl,
    gap: Spacing.md,
    borderWidth: 1.5,
    borderColor: "#efefef",
    ...Shadows.card,
  },
  planCardPopular: {
    borderColor: Colors.primary,
    borderWidth: 2,
  },

  // Badge (top-right corner)
  planBadge: {
    position: "absolute",
    top: -1,
    right: Spacing.xl,
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.md,
    paddingVertical: 5,
    borderBottomLeftRadius: Radius.md,
    borderBottomRightRadius: Radius.md,
  },
  planBadgeBestValue: {
    backgroundColor: "#d4a017",
  },
  planBadgeText: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    color: Colors.white,
    letterSpacing: 0.5,
  },
  planBadgeBestValueText: {
    color: Colors.white,
  },

  planCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8, // push content below the badge
  },
  planCardName: {
    fontFamily: Fonts.bold,
    fontSize: 17,
    color: Colors.black,
  },
  durationBadge: {
    backgroundColor: Colors.pillBackground,
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  durationBadgeText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    color: Colors.primary,
  },

  planCardPrice: {
    fontFamily: Fonts.extraBold,
    fontSize: 32,
    color: Colors.black,
    letterSpacing: -0.5,
  },
  planCardTagline: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
    marginTop: -Spacing.sm,
  },

  planFeatures: {
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  planFeatureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  planFeatureCheck: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    backgroundColor: Colors.pillBackground,
    alignItems: "center",
    justifyContent: "center",
  },
  planFeatureCheckPopular: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  planFeatureText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.darkGray,
    flex: 1,
  },

  planCta: {
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.md + 2,
    alignItems: "center",
    justifyContent: "center",
    marginTop: Spacing.xs,
  },
  planCtaPopular: {
    backgroundColor: Colors.primary,
  },
  planCtaBestValue: {
    backgroundColor: "#141414",
  },

  // Muted-but-still-themed variants for the untappable state.
  planCtaInactive: {
    backgroundColor: "#ececec",
  },
  planCtaPopularInactive: {
    backgroundColor: "#f7a3ce",
  },
  planCtaBestValueInactive: {
    backgroundColor: "#6f6f6f",
  },

  planCtaPressed: {
    opacity: 0.6,
  },
  planCtaText: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  planCtaTextOnDark: {
    color: Colors.white,
  },
});
