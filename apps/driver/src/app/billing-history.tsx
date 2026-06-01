import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Fragment } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ScreenHeader } from "@shedrives/ui/components/shared/screen-header";
import { Colors, Fonts, Spacing } from "@shedrives/ui/constants/theme";

import { billingHistory, type BillingEntry } from "@/data/payments";

function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString("en-NG")}`;
}

export default function BillingHistoryScreen() {
  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <SafeAreaView edges={["top"]}>
        <ScreenHeader title="Billing History" onBack={() => router.back()} />
      </SafeAreaView>

      <ScrollView
        contentContainerStyle={styles.listWrap}
        showsVerticalScrollIndicator={false}>
        {billingHistory.length > 0 ? (
          billingHistory.map((entry, i) => (
            <Fragment key={entry.id}>
              <BillingRow entry={entry} />
              {i < billingHistory.length - 1 ? (
                <View style={styles.divider} />
              ) : null}
            </Fragment>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No billing history yet</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function BillingRow({ entry }: { entry: BillingEntry }) {
  const isFailed = entry.status === "failed";
  const statusColor = isFailed ? Colors.danger : Colors.success;
  const statusLabel = isFailed ? "Failed" : "Completed";

  return (
    <View style={styles.row}>
      <View style={styles.rowLeft}>
        <Text style={styles.date}>{entry.date}</Text>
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
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xxxl,
  },
  emptyText: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.mutedText,
  },
});
