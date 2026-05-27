import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

import { formatNaira, type PayoutType } from '@/data/wallet';

type Props = {
  type: PayoutType;
  title: string;
  dateLabel: string;
  amount: number;
  status: string;
};

export function PayoutItem({ type, title, dateLabel, amount, status }: Props) {
  const isBank = type === 'bank';

  return (
    <View style={styles.row}>
      <View style={[styles.iconCircle, isBank ? styles.iconBank : styles.iconInstant]}>
        <Ionicons
          name={isBank ? 'business-outline' : 'card-outline'}
          size={18}
          color={isBank ? Colors.primary : Colors.darkGray}
        />
      </View>

      <View style={styles.text}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.date}>{dateLabel}</Text>
      </View>

      <View style={styles.amountCol}>
        <Text style={styles.amount}>-{formatNaira(amount)}</Text>
        <Text style={styles.status}>{status}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.lg,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBank: {
    backgroundColor: Colors.pillBackground,
  },
  iconInstant: {
    backgroundColor: Colors.lightGray,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.black,
  },
  date: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
    marginTop: 3,
  },
  amountCol: {
    alignItems: 'flex-end',
    gap: 2,
  },
  amount: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.primary,
  },
  status: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
  },
});
