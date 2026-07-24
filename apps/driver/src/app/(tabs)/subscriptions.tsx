import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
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

import { getMySubscription, type DriverSubscription } from "@shedrives/api";
import { Colors, Fonts, Radius, Spacing } from "@shedrives/ui/constants/theme";
import { usePullRefresh } from "@shedrives/ui/lib/use-pull-refresh";

import { ActivePlanCard } from "@/components/subscriptions/active-plan-card";
import { PayMethodModal } from "@/components/subscriptions/pay-method-modal";
import { formatNaira } from "@/components/subscriptions/plan-card";
import { PlanPicker } from "@/components/subscriptions/plan-picker";
import { plans } from "@/data/subscriptions";
import { useSubscribeFlow } from "@/lib/use-subscribe-flow";

/** "19 Jul 2025" */
function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function SubscriptionsScreen() {
  const [subscription, setSubscription] = useState<DriverSubscription | null>(null);
  const [loading, setLoading] = useState(true);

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

  return (
    <View style={[styles.root, isActive && styles.rootActive]}>
      <StatusBar style="dark" />
      <SafeAreaView edges={["top"]}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Subscription</Text>
        </View>
      </SafeAreaView>

      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator color={Colors.primary} />
        </View>
      ) : isActive ? (
        <ActiveSubscriptionView
          subscription={subscription!}
          refreshing={refreshing}
          onRefresh={onRefresh}
        />
      ) : (
        <PlanPicker
          refreshing={refreshing}
          onRefresh={onRefresh}
          subscribingId={subscribingId}
          onSubscribe={requestSubscribe}
          pendingStatus={subscription?.status === "pending"}
        />
      )}

      <PayMethodModal plan={pendingPlan} onClose={cancelPending} onSelect={confirmPending} />
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Active subscription view
// ─────────────────────────────────────────────────────────────────────────────

type ActiveSubscriptionViewProps = {
  subscription: DriverSubscription;
  refreshing: boolean;
  onRefresh: () => void;
};

function ActiveSubscriptionView({
  subscription,
  refreshing,
  onRefresh,
}: ActiveSubscriptionViewProps) {
  // The plan id is the same union the catalogue is keyed by, so this always
  // resolves; the fallbacks only guard a plan added server-side ahead of the app.
  const plan = plans.find((p) => p.id === subscription.plan) ?? null;

  return (
    <ScrollView
      contentContainerStyle={styles.activeScroll}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
      }>
      <ActivePlanCard
        planLabel={plan?.shortName ?? "Current plan"}
        periodDays={plan?.periodDays ?? 7}
        endsAt={subscription.currentPeriodEnd}
        autoRenew={subscription.autoRenew}
      />

      <Pressable
        onPress={() => {
          Haptics.selectionAsync();
          router.push("/manage-subscription");
        }}
        style={({ pressed }) => [styles.manageBtn, pressed && styles.manageBtnPressed]}>
        <Text style={styles.manageBtnText}>Manage Subscription</Text>
        <Ionicons name="chevron-forward" size={18} color={Colors.white} />
      </Pressable>

      <View style={styles.statsRow}>
        <Stat label="STARTED" value={formatShortDate(subscription.startedAt)} />
        <View style={styles.statDivider} />
        <Stat
          label="AMOUNT"
          value={`${formatNaira(subscription.amount)} ${plan?.rateSuffix ?? ""}`.trim()}
        />
        <View style={styles.statDivider} />
        <Stat label="AUTO-RENEW" value={subscription.autoRenew ? "On" : "Off"} />
      </View>

      <Text style={styles.footNote}>
        Need a longer plan? <Text style={styles.footNoteStrong}>Manage Subscription</Text> lets you
        switch, renew, or review past plans — all in one place.
      </Text>
    </ScrollView>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#f7f7f8",
  },
  // The subscribed screen sits on white so the pink plan card carries the colour.
  rootActive: {
    backgroundColor: Colors.white,
  },
  loader: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  // ── Header ─────────────────────────────────────────────────────────────────
  header: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.md,
    gap: 2,
  },
  headerTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 30,
    color: Colors.black,
  },

  // ── Active subscription scroll ─────────────────────────────────────────────
  activeScroll: {
    paddingTop: Spacing.sm,
    paddingBottom: 40,
  },

  manageBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    marginHorizontal: Spacing.xl,
    marginTop: Spacing.lg,
    paddingVertical: Spacing.lg + 2,
    borderRadius: Radius.lg,
    backgroundColor: "#141414",
  },
  manageBtnPressed: {
    opacity: 0.85,
  },
  manageBtnText: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.white,
  },

  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.xl,
    marginTop: Spacing.xl,
  },
  stat: {
    flex: 1,
    gap: 4,
  },
  statLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 10,
    letterSpacing: 0.8,
    color: Colors.mutedText,
  },
  statValue: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.black,
  },
  statDivider: {
    width: 1,
    height: 34,
    backgroundColor: "#ececec",
    marginHorizontal: Spacing.md,
  },

  footNote: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 20,
    color: Colors.mutedText,
    textAlign: "center",
    paddingHorizontal: Spacing.xl,
    marginTop: Spacing.xl,
  },
  footNoteStrong: {
    fontFamily: Fonts.bold,
    color: Colors.black,
  },
});
