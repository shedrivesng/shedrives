import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';

export type RideStatus = 'completed' | 'cancelled';

export type PaymentLineItem = {
  label: string;
  amount: number;
};

export type PaymentBreakdown = {
  baseFare: number;
  discount?: PaymentLineItem;
  fees?: PaymentLineItem[];
  total: number;
  method: {
    label: string;
    icon: React.ComponentProps<typeof Ionicons>['name'];
  };
};

export type Ride = {
  id: string;
  status: RideStatus;
  driverName?: string;
  driverInitial?: string;
  driverVerified?: boolean;
  rating?: number;
  carModel?: string;
  priceNgn: number;
  dateLabel: string;
  pickup: string;
  destination: string;
  payment?: PaymentBreakdown;
};

type Props = {
  ride: Ride;
  onPress?: () => void;
};

function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
  })}`;
}

const STATUS_META: Record<RideStatus, { label: string; color: string }> = {
  completed: { label: 'Completed', color: Colors.success },
  cancelled: { label: 'Cancelled', color: Colors.mutedText },
};

export function RideCard({ ride, onPress }: Props) {
  const status = STATUS_META[ride.status];
  const showAmount = ride.status === 'completed';

  return (
    <Pressable onPress={onPress} style={styles.row} hitSlop={4}>
      <View style={styles.body}>
        <Text style={styles.date}>{ride.dateLabel}</Text>
        <Text style={styles.location} numberOfLines={2}>
          {ride.destination}
        </Text>
        <Text style={[styles.status, { color: status.color }]}>{status.label}</Text>
      </View>

      <View style={styles.trailing}>
        {showAmount ? (
          <View style={styles.amountChip}>
            <View style={styles.amountIcon}>
              <Ionicons name="cash-outline" size={12} color={Colors.mutedText} />
            </View>
            <Text style={styles.amountText}>{formatNaira(ride.priceNgn)}</Text>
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
    fontFamily: Fonts.bold,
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
