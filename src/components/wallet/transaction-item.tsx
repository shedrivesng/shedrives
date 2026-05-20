import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Spacing } from '@/constants/theme';

export type TransactionType = 'ride' | 'topup';

const TYPE_LABEL: Record<TransactionType, string> = {
  ride: 'Ride',
  topup: 'Top-up',
};

type Props = {
  type: TransactionType;
  dateLabel: string;
  amountNgn: number;
  meta: string;
};

function formatSignedNaira(amount: number): string {
  const sign = amount >= 0 ? '+' : '-';
  return `${sign}₦${Math.abs(amount).toLocaleString('en-NG')}`;
}

export function TransactionItem({ type, dateLabel, amountNgn, meta }: Props) {
  const isPositive = amountNgn >= 0;

  return (
    <View style={styles.row}>
      <View style={styles.iconCircle}>
        <Ionicons
          name={type === 'topup' ? 'add' : 'car-sport'}
          size={18}
          color={type === 'topup' ? Colors.primary : Colors.mutedText}
        />
      </View>
      <View style={styles.text}>
        <Text style={styles.title}>{TYPE_LABEL[type]}</Text>
        <Text style={styles.date}>{dateLabel}</Text>
      </View>
      <View style={styles.amountCol}>
        <Text style={[styles.amount, isPositive && styles.amountPositive]}>
          {formatSignedNaira(amountNgn)}
        </Text>
        <Text style={[styles.meta, isPositive && styles.metaPositive]}>{meta}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.xl,
  },
  iconCircle: {
    width: 45,
    height: 45,
    borderRadius: 18,
    backgroundColor: Colors.lightGray,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
  },
  date: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
    marginTop: 5,
  },
  amountCol: {
    alignItems: 'flex-end',
    gap: 2,
  },
  amount: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.mutedText,
  },
  amountPositive: {
    color: Colors.primary,
  },
  meta: {
    fontFamily: Fonts.semiBold,
    fontSize: 10,
    color: Colors.mutedText,
    letterSpacing: 0.5,
  },
  metaPositive: {
    color: Colors.mutedText,
    letterSpacing: 0,
    fontFamily: Fonts.regular,
  },
});
