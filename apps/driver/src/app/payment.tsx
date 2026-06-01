import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ScreenHeader } from "@shedrives/ui/components/shared/screen-header";
import { Colors, Fonts, Radius, Spacing } from "@shedrives/ui/constants/theme";

import { EarningsPieChart } from "@/components/payments/earnings-pie-chart";
import {
  FilterChip,
  type FilterChipOption,
} from "@/components/payments/filter-chip";
import { PayoutAccountSheet } from "@/components/payments/payout-account-sheet";
import { paymentSummary } from "@/data/payment";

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

// Mock data for pie chart
const EARNINGS_DATA = [
  { label: "Completed Rides", value: 18850, color: "#ff1493" },
  { label: "Bonuses", value: 4000, color: "#ff69b4" },
  { label: "Tips", value: 2000, color: "#ffb3d9" },
];

// Dummy payout account data
const DUMMY_PAYOUT_ACCOUNT = {
  bankName: "GTBank",
  accountNumber: "0123456789",
  accountName: "Mary Okafor",
};

export default function PaymentScreen() {
  const [selectedFilter, setSelectedFilter] = useState("today");
  const [sheetVisible, setSheetVisible] = useState(false);
  const [payoutAccount, setPayoutAccount] = useState(DUMMY_PAYOUT_ACCOUNT);

  const handleSavePayoutAccount = useCallback(
    (data: {
      bankName: string;
      accountNumber: string;
      accountName: string;
    }) => {
      setPayoutAccount(data);
    },
    [],
  );

  const totalEarnings = EARNINGS_DATA.reduce(
    (sum, item) => sum + item.value,
    0,
  );

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <StatusBar style="dark" />
      <ScreenHeader title="Earnings" onBack={() => router.back()} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {/* Filter Chips */}
          <FilterChip
            options={FILTER_OPTIONS}
            selectedId={selectedFilter}
            onSelect={setSelectedFilter}
          />

          {/* Earnings Summary Card */}
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>TOTAL EARNINGS</Text>
            <Text style={styles.summaryDetail}>
              Based on {paymentSummary.completedRides} completed rides. Riders
              pay you directly — SheDrives does not hold this money.
            </Text>
          </View>

          {/* Pie Chart Analytics */}
          <View style={styles.analyticsSection}>
            <Text style={styles.sectionTitle}>Earnings Breakdown</Text>
            <EarningsPieChart
              data={EARNINGS_DATA}
              centerAmount={formatNaira(totalEarnings)}
              size={200}
            />
          </View>

          {/* Payout Account Section */}
          <View style={styles.payoutSection}>
            <View style={styles.payoutHeader}>
              <Text style={styles.sectionTitle}>Payout Account</Text>
              <Pressable
                onPress={() => setSheetVisible(true)}
                style={styles.changeButton}>
                <Text style={styles.changeButtonText}>Change</Text>
              </Pressable>
            </View>

            <View style={styles.payoutDetails}>
              <View style={styles.payoutRow}>
                <Text style={styles.payoutLabel}>Bank</Text>
                <Text style={styles.payoutValue}>{payoutAccount.bankName}</Text>
              </View>
              <View style={styles.payoutRow}>
                <Text style={styles.payoutLabel}>Account Number</Text>
                <Text style={styles.payoutValue}>
                  {payoutAccount.accountNumber}
                </Text>
              </View>
              <View style={styles.payoutRow}>
                <Text style={styles.payoutLabel}>Account Name</Text>
                <Text style={styles.payoutValue}>
                  {payoutAccount.accountName}
                </Text>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Payout Account Sheet */}
      <PayoutAccountSheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
        initialBankName={payoutAccount.bankName}
        initialAccountNumber={payoutAccount.accountNumber}
        initialAccountName={payoutAccount.accountName}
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
  summaryDetail: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.mutedText,
    marginTop: 6,
  },
  analyticsSection: {
    paddingHorizontal: Spacing.xl,
    gap: Spacing.lg,
  },
  sectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.black,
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
  },
  payoutLabel: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.mutedText,
  },
  payoutValue: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.black,
  },
});
