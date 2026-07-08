import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { formatDuration } from '@shedrives/ui/lib/format-duration';

import type { DriverTrip } from '@/data/rides';

const AVATAR = require('@/assets/images/placeholder.webp');

type Props = {
  trip: DriverTrip;
  onDetails?: () => void;
};

function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`;
}

export function TripCard({ trip, onDetails }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.person}>
          <View style={styles.avatarWrap}>
            <Image source={AVATAR} style={styles.avatar} contentFit="cover" />
            {trip.riderVerified ? (
              <View style={styles.verifiedBadge}>
                <Ionicons name="checkmark" size={10} color={Colors.white} />
              </View>
            ) : null}
          </View>
          <View style={styles.nameBlock}>
            <Text style={styles.name}>{trip.riderName}</Text>
            <Text style={styles.date}>{trip.dateLabel}</Text>
          </View>
        </View>

        <View style={styles.priceCol}>
          <Text style={styles.price}>{formatNaira(trip.price)}</Text>
          <Text style={styles.distance}>{trip.distanceMiles} miles</Text>
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.locations}>
        <View style={styles.locRow}>
          <Text style={styles.locLabel}>PICKUP</Text>
          <Text style={styles.locText} numberOfLines={1}>
            {trip.pickup}
          </Text>
        </View>
        <View style={styles.locRow}>
          <Text style={styles.locLabel}>DROP OFF</Text>
          <Text style={styles.locText} numberOfLines={1}>
            {trip.dropoff}
          </Text>
        </View>
      </View>

      <View style={styles.bottomRow}>
        <View style={styles.meta}>
          <Ionicons name="time-outline" size={13} color={Colors.mutedText} />
          <Text style={styles.metaText}>{formatDuration(trip.durationMin)}</Text>
          <View style={styles.metaDot} />
          <Ionicons name="star" size={12} color="#f5a623" />
          <Text style={styles.metaText}>{trip.rating.toFixed(1)}</Text>
        </View>
        <Pressable onPress={onDetails} hitSlop={6}>
          <Text style={styles.detailsLink}>Details →</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: '#f0e6eb',
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  person: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  avatarWrap: {
    width: 40,
    height: 40,
    position: 'relative',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  verifiedBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.white,
  },
  nameBlock: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.black,
  },
  date: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    color: Colors.mutedText,
  },
  priceCol: {
    alignItems: 'flex-end',
    gap: 2,
  },
  price: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.primary,
  },
  distance: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    color: Colors.mutedText,
  },
  divider: {
    height: 1,
    backgroundColor: '#f0e6eb',
  },
  locations: {
    gap: Spacing.sm,
  },
  locRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  locLabel: {
    width: 64,
    fontFamily: Fonts.bold,
    fontSize: 10,
    letterSpacing: 0.5,
    color: Colors.mutedText,
  },
  locText: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.darkGray,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
  },
  metaDot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: Colors.mutedText,
    marginHorizontal: 2,
  },
  detailsLink: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.primary,
  },
});
