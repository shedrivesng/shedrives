import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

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
  onDetails?: () => void;
  onReport?: () => void;
};

function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG', { minimumFractionDigits: amount % 1 === 0 ? 0 : 2 })}`;
}

const MUTED = '#9a9a9a';

export function RideCard({ ride, onDetails, onReport }: Props) {
  const hasDriver = !!ride.driverName;
  const isCancelled = ride.status === 'cancelled';

  const accent = isCancelled ? MUTED : Colors.primary;
  const heading = isCancelled ? MUTED : Colors.black;
  const body = isCancelled ? MUTED : Colors.darkGray;
  const meta = isCancelled ? MUTED : Colors.mutedText;

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.avatar}>
          {hasDriver ? (
            <Text style={[styles.avatarInitial, { color: accent }]}>
              {ride.driverInitial ?? '?'}
            </Text>
          ) : (
            <Ionicons name="person" size={22} color={MUTED} />
          )}
        </View>

        <View style={styles.driverInfo}>
          <View style={styles.nameRow}>
            <Text style={[styles.driverName, { color: heading }]} numberOfLines={1}>
              {ride.driverName ?? 'Searching…'}
            </Text>
            {ride.driverVerified ? (
              <Ionicons name="checkmark-circle" size={14} color={accent} />
            ) : null}
          </View>
          {hasDriver ? (
            <Text style={[styles.metaText, { color: meta }]} numberOfLines={1}>
              <Text style={{ color: accent }}>★ </Text>
              {ride.rating?.toFixed(1)} • {ride.carModel}
            </Text>
          ) : (
            <Text style={[styles.metaText, { color: meta }]}>Unassigned</Text>
          )}
        </View>

        <View style={styles.priceCol}>
          <Text style={[styles.price, { color: accent }]}>{formatNaira(ride.priceNgn)}</Text>
          <Text style={[styles.date, { color: meta }]}>{ride.dateLabel}</Text>
        </View>
      </View>

      <View style={styles.locations}>
        <View style={styles.locationRow}>
          <View style={[styles.pickupIcon, { borderColor: accent }]}>
            <View style={[styles.pickupInner, { backgroundColor: accent }]} />
          </View>
          <Text style={[styles.locationText, { color: body }]} numberOfLines={1}>
            {ride.pickup}
          </Text>
        </View>
        <View style={styles.locationRow}>
          <Ionicons name="location" size={16} color={accent} style={styles.destIcon} />
          <Text style={[styles.locationText, { color: body }]} numberOfLines={1}>
            {ride.destination}
          </Text>
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.footer}>
        <View style={styles.statusChip}>
          <Text style={[styles.statusText, { color: accent }]}>
            {isCancelled ? 'Cancelled' : 'Completed'}
          </Text>
        </View>
        {isCancelled ? (
          <Pressable onPress={onReport} hitSlop={8}>
            <Text style={[styles.reportLink, { color: MUTED }]}>Report Issue</Text>
          </Pressable>
        ) : (
          <Pressable onPress={onDetails} hitSlop={8} style={styles.detailsLink}>
            <Text style={[styles.detailsText, { color: accent }]}>Details</Text>
            <Ionicons name="chevron-forward" size={14} color={accent} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    padding: Spacing.lg + 2,
    gap: Spacing.lg,
    borderWidth: 1,
    borderColor: '#f0e6eb',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.lg,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.lightGray,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontFamily: Fonts.bold,
    fontSize: 18,
  },
  driverInfo: {
    flex: 1,
    gap: 6,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  driverName: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
  },
  metaText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 18,
  },
  priceCol: {
    alignItems: 'flex-end',
    gap: 6,
  },
  price: {
    fontFamily: Fonts.bold,
    fontSize: 15,
  },
  date: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    textAlign: 'right',
    lineHeight: 16,
  },
  locations: {
    gap: Spacing.md,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  pickupIcon: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickupInner: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  destIcon: {
    width: 16,
    textAlign: 'center',
    // marginBottom: 20,
  },
  locationText: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    // marginBottom: 10,
  },
  divider: {
    height: 1,
    backgroundColor: '#f0e6eb',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    backgroundColor: Colors.pillBackground,
  },
  statusText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
  },
  reportLink: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
  },
  detailsLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  detailsText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
  },
});
