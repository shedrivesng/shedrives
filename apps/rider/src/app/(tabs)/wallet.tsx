import { StatusBar } from 'expo-status-bar';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SectionHeader } from '@shedrives/ui/components/shared/section-header';
import { TabsHeader } from '@/components/shared/tabs-header';
import { BalanceCard } from '@/components/wallet/balance-card';
import { InviteCard } from '@/components/wallet/invite-card';
import { PaymentMethodItem } from '@/components/wallet/payment-method-item';
import { SavingsCard } from '@/components/wallet/savings-card';
import { TransactionItem } from '@/components/wallet/transaction-item';
import { Colors, Spacing } from '@shedrives/ui/constants/theme';
import { PAYMENT_METHODS, RECENT_TRANSACTIONS, WALLET_SUMMARY } from '@/data/wallet';

export default function WalletScreen() {
  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <StatusBar style="dark" />
      <TabsHeader title="Wallet" />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        <BalanceCard balance={WALLET_SUMMARY.balanceNgn} />

        <SavingsCard amount={WALLET_SUMMARY.monthlySavingsNgn} tier={WALLET_SUMMARY.tier} />

        <View style={styles.section}>
          <SectionHeader
            title="Payment Methods"
            actionLabel="Add New Card"
            actionIcon="add"
            actionVariant="primary"
          />
          <View style={styles.list}>
            {PAYMENT_METHODS.map((pm) => (
              <PaymentMethodItem
                key={pm.id}
                name={pm.name}
                subtitle={pm.subtitle}
                isDefault={pm.isDefault}
              />
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader title="Transaction History" actionLabel="View All" actionVariant="muted" />
          <View style={styles.txList}>
            {RECENT_TRANSACTIONS.map((tx, i) => (
              <View key={tx.id}>
                <TransactionItem
                  type={tx.type}
                  dateLabel={tx.dateLabel}
                  amountNgn={tx.amountNgn}
                  meta={tx.meta}
                />
                {i < RECENT_TRANSACTIONS.length - 1 ? <View style={styles.txDivider} /> : null}
              </View>
            ))}
          </View>
        </View>

        <InviteCard />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  scroll: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxl,
    gap: Spacing.xxl,
  },
  section: {
    gap: Spacing.md,
  },
  list: {
    gap: Spacing.sm,
  },
  txList: {
    backgroundColor: Colors.authBackground,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#f0e6eb',
    paddingHorizontal: Spacing.md,
  },
  txDivider: {
    height: 1,
    backgroundColor: '#f0e6eb',
  },
});
