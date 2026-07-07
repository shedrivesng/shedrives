import {
  getDriverEarnings,
  getPayoutAccount,
  savePayoutAccount,
  type EarningsRange,
  type PayoutAccount,
} from "@shedrives/api";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ScreenHeader } from "@shedrives/ui/components/shared/screen-header";
import { Colors, Fonts, Radius, Spacing } from "@shedrives/ui/constants/theme";
import { usePullRefresh } from "@shedrives/ui/lib/use-pull-refresh";

import { EarningsPieChart } from "@/components/payments/earnings-pie-chart";
import {
  FilterChip,
  type FilterChipOption,
} from "@/components/payments/filter-chip";
import { PayoutAccountSheet } from "@/components/payments/payout-account-sheet";

function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

const FILTER_OPTIONS: FilterChipOption[] = [
  { id: "today", label: "Today" },
  { id: "thisWeek", label: "This Week" },
  { id: "lastWeek", label: "Last Week" },
  { id: "thisMonth", label: "This month" },
  { id: "last3Months", label: "Last 3 months" },
  { id: "last6Months", label: "Last 6 months" },
];

// Slice colours for the earnings-by-ride-type pie, cycled in order.
const SLICE_COLORS = ["#ff1493", "#ff69b4", "#ffb3d9", "#c71585", "#ff85c2"];

export default function PaymentScreen() {
  const [selectedFilter, setSelectedFilter] = useState<EarningsRange>("today");
  const [sheetVisible, setSheetVisible] = useState(false);
  // null = not yet loaded or no account on file (drivers add one below).
  const [payoutAccount, setPayoutAccount] = useState<PayoutAccount | null>(null);
  const [earnings, setEarnings] = useState<{
    total: number;
    completedRides: number;
    pie: { label: string; value: number; color: string }[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  const loadEarnings = useCallback(async () => {
    try {
      const data = await getDriverEarnings(selectedFilter);
      setEarnings({
        total: data.total,
        completedRides: data.completedRides,
        pie: data.byType.map((slice, i) => ({
          ...slice,
          color: SLICE_COLORS[i % SLICE_COLORS.length],
        })),
      });
    } catch {
      setEarnings({ total: 0, completedRides: 0, pie: [] });
    }
  }, [selectedFilter]);

  useEffect(() => {
    let cancelled = false;
    // Only show the full-screen spinner on the very first load. On later filter
    // changes we keep the current chart on screen while the new range loads, so
    // switching ranges feels instant instead of blanking to a spinner each tap.
    setLoading((prev) => (earnings === null ? true : prev));
    loadEarnings().finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadEarnings]);

  // Arriving from the Home payout nudge (`/payment?add=1`) opens the sheet
  // straight away so the driver can add their account in one tap.
  const { add } = useLocalSearchParams<{ add?: string }>();
  useEffect(() => {
    if (add === "1") setSheetVisible(true);
  }, [add]);

  // Load the driver's saved payout account (null until they add one).
  const loadPayout = useCallback(async () => {
    try {
      const acc = await getPayoutAccount();
      setPayoutAccount(acc);
    } catch {
      /* non-fatal: treat as "no account yet" so the add prompt shows */
    }
  }, []);

  useEffect(() => {
    loadPayout();
  }, [loadPayout]);

  // Pull-to-refresh refetches both the earnings and the payout account.
  const { refreshing, onRefresh } = usePullRefresh(
    useCallback(async () => {
      await Promise.all([loadEarnings(), loadPayout()]);
    }, [loadEarnings, loadPayout]),
  );

  const handleSavePayoutAccount = useCallback((data: PayoutAccount) => {
    // Optimistic: reflect immediately, then persist.
    setPayoutAccount(data);
    savePayoutAccount(data).catch(() => {
      /* the sheet already closed; a failed write surfaces on next reload */
    });
  }, []);

  const totalEarnings = earnings?.total ?? 0;
  const hasBreakdown = (earnings?.pie.length ?? 0) > 0;

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <StatusBar style="dark" />
      <ScreenHeader title="Earnings" onBack={() => router.back()} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
          }>
          {/* Filter Chips */}
          <FilterChip
            options={FILTER_OPTIONS}
            selectedId={selectedFilter}
            onSelect={(id) => setSelectedFilter(id as EarningsRange)}
          />

          {/* Earnings Summary Card */}
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>TOTAL EARNINGS</Text>
            <Text style={styles.summaryAmount}>
              {loading ? "-" : formatNaira(totalEarnings)}
            </Text>
            <Text style={styles.summaryDetail}>
              Based on {earnings?.completedRides ?? 0} completed{" "}
              {(earnings?.completedRides ?? 0) === 1 ? "ride" : "rides"}. Riders
              pay you directly - SheDrives does not hold this money.
            </Text>
          </View>

          {/* Pie Chart Analytics */}
          <View style={styles.analyticsSection}>
            <Text style={styles.sectionTitle}>Earnings Breakdown</Text>
            {loading ? (
              <ActivityIndicator color={Colors.primary} style={styles.loader} />
            ) : hasBreakdown ? (
              <EarningsPieChart
                data={earnings!.pie}
                centerAmount={formatNaira(totalEarnings)}
                size={200}
              />
            ) : (
              <Text style={styles.emptyText}>
                No completed rides in this period yet.
              </Text>
            )}
          </View>

          {/* Payout Account Section */}
          <View style={styles.payoutSection}>
            <View style={styles.payoutHeader}>
              <Text style={styles.sectionTitle}>Payout Account</Text>
              {payoutAccount ? (
                <Pressable
                  onPress={() => setSheetVisible(true)}
                  style={styles.changeButton}>
                  <Text style={styles.changeButtonText}>Change</Text>
                </Pressable>
              ) : null}
            </View>

            {payoutAccount ? (
              <View style={styles.payoutDetails}>
                <View style={styles.payoutRow}>
                  <Text style={styles.payoutLabel}>Bank</Text>
                  <Text style={styles.payoutValue} numberOfLines={1}>
                    {payoutAccount.bankName}
                  </Text>
                </View>
                <View style={styles.payoutRow}>
                  <Text style={styles.payoutLabel}>Account Number</Text>
                  <Text style={styles.payoutValue} numberOfLines={1}>
                    {payoutAccount.accountNumber}
                  </Text>
                </View>
                <View style={styles.payoutRow}>
                  <Text style={styles.payoutLabel}>Account Name</Text>
                  <Text style={styles.payoutValue} numberOfLines={1}>
                    {payoutAccount.accountName}
                  </Text>
                </View>
              </View>
            ) : (
              <Pressable
                style={styles.addAccountCard}
                onPress={() => setSheetVisible(true)}>
                <View style={styles.addAccountIcon}>
                  <Ionicons name="add" size={22} color={Colors.primary} />
                </View>
                <View style={styles.addAccountText}>
                  <Text style={styles.addAccountTitle}>Add a payout account</Text>
                  <Text style={styles.addAccountBody}>
                    Tell riders where to pay you. Add your bank account to get
                    started.
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={Colors.mutedText}
                />
              </Pressable>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Payout Account Sheet */}
      <PayoutAccountSheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
        initialBankName={payoutAccount?.bankName ?? ""}
        initialAccountNumber={payoutAccount?.accountNumber ?? ""}
        initialAccountName={payoutAccount?.accountName ?? ""}
        onSave={handleSavePayoutAccount}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    paddingBottom: Spacing.xl,
    gap: Spacing.xl,
  },
  summaryCard: {
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    marginHorizontal: Spacing.xl,
    gap: 6,
  },
  summaryLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    letterSpacing: 0.8,
    color: Colors.mutedText,
  },
  summaryAmount: {
    fontFamily: Fonts.extraBold,
    fontSize: 32,
    color: Colors.black,
    marginTop: 2,
  },
  summaryDetail: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.mutedText,
    marginTop: 6,
  },
  loader: {
    paddingVertical: Spacing.xl,
  },
  emptyText: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.mutedText,
    paddingVertical: Spacing.lg,
  },
  analyticsSection: {
    paddingHorizontal: Spacing.xl,
    gap: Spacing.lg,
  },
  sectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.darkGray,
  },
  payoutSection: {
    paddingHorizontal: Spacing.xl,
    gap: Spacing.lg,
  },
  payoutHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  changeButton: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
  },
  changeButtonText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.primary,
  },
  payoutDetails: {
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  payoutRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: Spacing.md,
  },
  payoutLabel: {
    flexShrink: 0,
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.mutedText,
  },
  // Takes the remaining width and ellipsizes, so a long verified account name
  // (e.g. a double-barrelled name) truncates instead of overflowing the card.
  payoutValue: {
    flex: 1,
    textAlign: "right",
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.black,
  },
  addAccountCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
  },
  addAccountIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  addAccountText: {
    flex: 1,
    gap: 2,
  },
  addAccountTitle: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.black,
  },
  addAccountBody: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.mutedText,
  },
});
