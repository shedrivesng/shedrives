import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Fragment, useEffect, useState } from "react";
import {
  ActivityIndicator,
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
import { Colors, Fonts, Spacing } from "@shedrives/ui/constants/theme";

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

  useEffect(() => {
    let active = true;
    listSubscriptionPayments()
      .then((rows) => {
        if (active) setPayments(rows);
      })
      .catch(() => {
        if (active) setPayments([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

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
          showsVerticalScrollIndicator={false}>
          {payments.length > 0 ? (
            payments.map((entry, i) => (
              <Fragment key={entry.id}>
                <BillingRow entry={entry} />
                {i < payments.length - 1 ? (
                  <View style={styles.divider} />
                ) : null}
              </Fragment>
            ))
          ) : (
            <EmptyState
              icon="receipt-outline"
              title="No billing history yet"
              body="Your subscription payments will appear here."
            />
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
