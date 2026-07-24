import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { useAnimatedPress } from '@shedrives/ui/hooks/use-animated-press';
import { formatDuration } from '@shedrives/ui/lib/format-duration';

type Props = {
  name: string;
  avatarUrl?: string | null;
  // Ride tier label (e.g. "Standard") — shown as the top-left pill.
  tier?: string;
  price: string;
  // Approach leg: driver → pickup ("X min (Y km) away").
  approachMin: number;
  approachKm: string;
  // Trip leg: pickup → drop-off ("X min (Y km) trip").
  tripMin: number;
  tripKm: string;
  pickup: string;
  dropoff: string;
  payment: string;
  // Tapping the card opens the full-screen confirmation (map + Accept/Decline).
  onPress: () => void;
};

export function RideRequestCard({
  name,
  avatarUrl,
  tier = 'Standard',
  price,
  approachMin,
  approachKm,
  tripMin,
  tripKm,
  pickup,
  dropoff,
  payment,
  onPress,
}: Props) {
  const press = useAnimatedPress(0.98);

  return (
    <Animated.View style={press.style}>
      <Pressable
        style={styles.card}
        onPress={onPress}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}>
        {/* Tier + payment */}
        <View style={styles.tagRow}>
          <View style={styles.tierPill}>
            <Text style={styles.tierText}>{tier}</Text>
          </View>
          <View style={styles.paymentPill}>
            <Text style={styles.paymentText}>{payment}</Text>
          </View>
        </View>

        {/* Rider + fare */}
        <View style={styles.headRow}>
          <View style={styles.person}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatar} contentFit="cover" />
            ) : (
              <View style={styles.avatar}>
                <Ionicons name="person" size={20} color={Colors.primary} />
              </View>
            )}
            <Text style={styles.name} numberOfLines={1}>
              {name}
            </Text>
          </View>
          <Text style={styles.price}>{price}</Text>
        </View>

        {/* Two-leg timeline: ⬇ how far to reach her, ⬆ how long the trip runs. */}
        <View style={styles.route}>
          <View style={styles.leg}>
            <View style={styles.timelineCol}>
              <Ionicons name="arrow-down" size={14} color={Colors.primary} />
              <View style={styles.connector} />
            </View>
            <View style={styles.legText}>
              <Text style={styles.legHeadline}>
                {formatDuration(approachMin)} ({approachKm} km) away
              </Text>
              <Text style={styles.legAddress} numberOfLines={1}>
                {pickup}
              </Text>
            </View>
          </View>
          <View style={styles.leg}>
            <View style={styles.timelineCol}>
              <Ionicons name="arrow-up" size={14} color={Colors.mutedText} />
            </View>
            <View style={styles.legText}>
              <Text style={styles.legHeadline}>
                {formatDuration(tripMin)} ({tripKm} km) trip
              </Text>
              <Text style={styles.legAddress} numberOfLines={1}>
                {dropoff}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={styles.tapHintText}>Tap to respond</Text>
          <Ionicons name="chevron-forward" size={14} color={Colors.primary} />
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.lightGray,
    padding: Spacing.lg,
    gap: Spacing.md,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tierPill: {
    backgroundColor: Colors.black,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
  },
  tierText: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: Colors.white,
  },
  paymentPill: {
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
  },
  paymentText: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
    color: Colors.primary,
  },
  headRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    flex: 1,
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  price: {
    fontFamily: Fonts.extraBold,
    fontSize: 22,
    color: Colors.primary,
  },
  route: {
    gap: 0,
  },
  leg: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  timelineCol: {
    width: 16,
    alignItems: 'center',
  },
  connector: {
    width: 2,
    flex: 1,
    minHeight: 14,
    backgroundColor: Colors.inputBorder,
    marginVertical: 2,
  },
  legText: {
    flex: 1,
    paddingBottom: Spacing.md,
    gap: 1,
  },
  legHeadline: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.black,
  },
  legAddress: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 2,
  },
  tapHintText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    color: Colors.primary,
  },
});
