import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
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
  listSubscriptionPayments,
  type SubscriptionPayment,
} from "@shedrives/api";
import { ScreenHeader } from "@shedrives/ui/components/shared/screen-header";
import { EmptyState } from "@shedrives/ui/components/ui/empty-state";
import { Colors, Fonts, Radius, Spacing } from "@shedrives/ui/constants/theme";
import { usePullRefresh } from "@shedrives/ui/lib/use-pull-refresh";

// Time windows the driver can narrow the ledger to. "week"/"month" mean the
// rolling last 7 / 30 days, which is what a driver scanning recent charges
// expects (not "this calendar month").
type RangeFilter = "all" | "week" | "month";

const FILTERS: { id: RangeFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "week", label: "This week" },
  { id: "month", label: "This month" },
];

const DAY_MS = 24 * 60 * 60 * 1000;

function isWithinRange(iso: string, range: RangeFilter): boolean {
  if (range === "all") return true;
  const days = range === "week" ? 7 : 30;
  return Date.now() - new Date(iso).getTime() <= days * DAY_MS;
}

function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString("en-NG")}`;
}

function formatPaidAt(iso: string): string {
  return new Date(iso).toLocaleString("en-NG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function BillingHistoryScreen() {
  const [payments, setPayments] = useState<SubscriptionPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState<RangeFilter>("all");

  const visible = useMemo(
    () => payments.filter((p) => isWithinRange(p.paidAt, range)),
    [payments, range],
  );

  const load = useCallback(async () => {
    try {
      const rows = await listSubscriptionPayments();
      setPayments(rows);
    } catch {
      // keep current list
    }
  }, []);

  useEffect(() => {
    let active = true;
    load().finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [load]);

  const { refreshing, onRefresh } = usePullRefresh(load);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <SafeAreaView edges={["top"]}>
        <ScreenHeader title="Billing History" onBack={() => router.back()} />
      </SafeAreaView>

      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator color={Colors.primary} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.listWrap}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
          }>
          {payments.length > 0 ? (
            <View style={styles.segment}>
              {FILTERS.map((f) => {
                const selected = range === f.id;
                return (
                  <Pressable
                    key={f.id}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setRange(f.id);
                    }}
                    style={[
                      styles.segmentItem,
                      selected && styles.segmentItemActive,
                    ]}>
                    <Text
                      style={[
                        styles.segmentLabel,
                        selected && styles.segmentLabelActive,
                      ]}>
                      {f.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {payments.length === 0 ? (
            <EmptyState
              icon="receipt-outline"
              title="No billing history yet"
              body="Your subscription payments will appear here."
            />
          ) : visible.length === 0 ? (
            <EmptyState
              icon="receipt-outline"
              title="Nothing in this period"
              body="No payments fall within the selected range."
            />
          ) : (
            visible.map((entry, i) => (
              <Fragment key={entry.id}>
                <BillingRow entry={entry} />
                {i < visible.length - 1 ? (
                  <View style={styles.divider} />
                ) : null}
              </Fragment>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}

function BillingRow({ entry }: { entry: SubscriptionPayment }) {
  const isFailed = entry.status === "failed";
  const statusColor = isFailed ? Colors.danger : Colors.success;
  const statusLabel = isFailed ? "Failed" : "Completed";
  const planLabel = entry.plan === "weekly" ? "Weekly Plan" : "Monthly Plan";

  return (
    <View style={styles.row}>
      <View style={styles.rowLeft}>
        <Text style={styles.date}>
          {formatPaidAt(entry.paidAt)} · {planLabel}
        </Text>
        <Text style={styles.amount}>{formatNaira(entry.amount)}</Text>
        <Text style={[styles.status, { color: statusColor }]}>
          {statusLabel}
        </Text>
      </View>
    </View>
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
  listWrap: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
    paddingTop: Spacing.md,
    // Lets the empty state (flex:1) fill and centre below the filter, while a
    // populated list still starts at the top.
    flexGrow: 1,
  },
  segment: {
    flexDirection: "row",
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.lg,
    padding: 4,
    marginBottom: Spacing.md,
  },
  segmentItem: {
    flex: 1,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    alignItems: "center",
  },
  segmentItemActive: {
    backgroundColor: Colors.white,
  },
  segmentLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.mutedText,
  },
  segmentLabelActive: {
    color: Colors.black,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.lg,
    gap: Spacing.md,
  },
  rowLeft: {
    flex: 1,
    gap: 4,
  },
  date: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
  },
  amount: {
    fontFamily: Fonts.extraBold,
    fontSize: 18,
    color: Colors.black,
  },
  status: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: "#f0f0f0",
  },
});
