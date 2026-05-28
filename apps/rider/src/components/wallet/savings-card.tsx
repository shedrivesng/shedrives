import { StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

type Props = {
  amount: number;
  tier?: string;
};

function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`;
}

export function SavingsCard({ amount, tier = 'Gold Tier' }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.label}>Monthly Savings</Text>
      <View style={styles.amountRow}>
        <Text style={styles.amount}>{formatNaira(amount)}</Text>
        <Text style={styles.promo}>Promos used</Text>
      </View>
      <Text style={styles.description}>{tier} member benefits applied automatically.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.lightGray,
    borderWidth: 1,
    borderColor: '#cfd3da',
    borderRadius: Radius.md,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  label: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.md,
  },
  amount: {
    fontFamily: Fonts.extraBold,
    fontSize: 20,
    color: Colors.primary,
  },
  promo: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    color: Colors.primary,
  },
  description: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
    marginTop: 2,
  },
});
