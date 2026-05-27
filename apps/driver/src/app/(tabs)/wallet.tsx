import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';

import { DriverHeader } from '@/components/shared/driver-header';
import { BalanceCard } from '@/components/wallet/balance-card';
import { BonusCard } from '@/components/wallet/bonus-card';
import { PayoutItem } from '@/components/wallet/payout-item';
import { RatingCard } from '@/components/wallet/rating-card';
import { StatCard } from '@/components/wallet/stat-card';
import { bonus, formatNaira, payouts, walletSummary } from '@/data/wallet';

export default function WalletTab() {
  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <SafeAreaView edges={['top']}>
        <DriverHeader onSos={() => { /* TODO: trigger SOS */ }} />
      </SafeAreaView>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        <BalanceCard balance={walletSummary.balance} onWithdraw={() => { /* TODO: withdraw */ }} />

        <View style={styles.statsRow}>
          <StatCard
            icon={<Ionicons name="car-outline" size={22} color={Colors.primary} />}
            label="Rides Completed"
            value={String(walletSummary.ridesCompleted)}
          />
          <StatCard
            icon={<MaterialCommunityIcons name="hand-heart" size={22} color={Colors.primary} />}
            label="Tips Earned"
            value={formatNaira(walletSummary.tipsEarned)}
          />
        </View>

        <RatingCard rating={walletSummary.rating} badge="TOP DRIVER" />

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Payouts</Text>
            <Pressable hitSlop={8}>
              <Text style={styles.viewAll}>View All</Text>
            </Pressable>
          </View>

          <View style={styles.payoutList}>
            {payouts.map((payout, index) => (
              <View key={payout.id}>
                <PayoutItem
                  type={payout.type}
                  title={payout.title}
                  dateLabel={payout.dateLabel}
                  amount={payout.amount}
                  status={payout.status}
                />
                {index < payouts.length - 1 ? <View style={styles.divider} /> : null}
              </View>
            ))}
          </View>
        </View>

        <BonusCard
          title={bonus.title}
          description={bonus.description}
          ridesDone={bonus.ridesDone}
          ridesTotal={bonus.ridesTotal}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  scroll: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
    gap: Spacing.lg,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  section: {
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 20,
    color: Colors.black,
  },
  viewAll: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.primary,
  },
  payoutList: {
    backgroundColor: Colors.lightGray,
    borderRadius: 16,
    paddingHorizontal: Spacing.lg,
  },
  divider: {
    height: 1,
    backgroundColor: '#e6e6e6',
  },
});
