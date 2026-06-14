import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';

import type { TripHistoryEntry } from '@/data/rides';

type Props = {
  entry: TripHistoryEntry;
  onPress?: () => void;
};

function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const STATUS_META: Record<
  TripHistoryEntry['status'],
  { label: string; color: string }
> = {
  finished: { label: 'Finished', color: Colors.success },
  declined: { label: 'You declined', color: Colors.danger },
  cancelled: { label: 'Cancelled', color: Colors.mutedText },
};

export function TripHistoryItem({ entry, onPress }: Props) {
  const status = STATUS_META[entry.status];
  const showAmount = entry.status === 'finished' && entry.amount != null;

  return (
    <Pressable onPress={onPress} style={styles.row} hitSlop={4}>
      <View style={styles.body}>
        <Text style={styles.date}>{entry.dateLabel}</Text>
        <Text style={styles.location} numberOfLines={2}>
          {entry.location}
        </Text>
        <Text style={[styles.status, { color: status.color }]}>{status.label}</Text>
      </View>

      <View style={styles.trailing}>
        {showAmount && entry.amount != null ? (
          <View style={styles.amountChip}>
            <View style={styles.amountIcon}>
              <Ionicons name="cash-outline" size={12} color={Colors.mutedText} />
            </View>
            <Text style={styles.amountText}>{formatNaira(entry.amount)}</Text>
          </View>
        ) : null}
        <Ionicons name="chevron-forward" size={18} color={Colors.mutedText} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.lg,
  },
  body: {
    flex: 1,
    gap: 4,
  },
  date: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
  },
  location: {
    // fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
    lineHeight: 20,
  },
  status: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    marginTop: 2,
  },
  trailing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  amountChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  amountIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amountText: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.black,
  },
});
