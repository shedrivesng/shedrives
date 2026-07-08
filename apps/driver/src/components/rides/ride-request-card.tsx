import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { useAnimatedPress } from '@shedrives/ui/hooks/use-animated-press';
import { formatDuration } from '@shedrives/ui/lib/format-duration';

type Props = {
  name: string;
  avatarUrl?: string | null;
  price: string;
  distanceMiles: string;
  etaMin: number;
  pickup: string;
  dropoff: string;
  payment: string;
  // Short tag in the top-left of the card (e.g. "Nearest").
  tag?: string;
  // Tapping the card opens the accept sheet (where accept/decline happen).
  onPress: () => void;
};

export function RideRequestCard({
  name,
  avatarUrl,
  price,
  distanceMiles,
  etaMin,
  pickup,
  dropoff,
  payment,
  tag = 'Nearest',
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
        {/* Tags */}
        <View style={styles.tagRow}>
          <View style={styles.tagPill}>
            <Ionicons name="location" size={12} color={Colors.primary} />
            <Text style={styles.tagText}>{tag}</Text>
          </View>
          <View style={styles.paymentPill}>
            <Text style={styles.paymentText}>{payment}</Text>
          </View>
        </View>

        {/* Rider + price */}
        <View style={styles.headRow}>
          <View style={styles.person}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatar} contentFit="cover" />
            ) : (
              <View style={styles.avatar}>
                <Ionicons name="person" size={20} color={Colors.primary} />
              </View>
            )}
            <View style={styles.personText}>
              <Text style={styles.name}>{name}</Text>
            </View>
          </View>
          <Text style={styles.price}>{price}</Text>
        </View>

        {/* Route */}
        <View style={styles.route}>
          <View style={styles.routeItem}>
            <Ionicons name="ellipse" size={10} color={Colors.primary} />
            <Text style={styles.routeText} numberOfLines={1}>
              {pickup}
            </Text>
          </View>
          <View style={styles.routeItem}>
            <Ionicons name="ellipse" size={10} color={Colors.mutedText} />
            <Text style={styles.routeText} numberOfLines={1}>
              {dropoff}
            </Text>
          </View>
        </View>

        {/* Meta */}
        <View style={styles.footer}>
          <View style={styles.meta}>
            <View style={styles.metaItem}>
              <Ionicons name="navigate-outline" size={14} color={Colors.primary} />
              <Text style={styles.metaDistance}>{distanceMiles}km away</Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="time-outline" size={14} color={Colors.mutedText} />
              <Text style={styles.metaTime}>{formatDuration(etaMin)}</Text>
            </View>
          </View>
          <View style={styles.tapHint}>
            <Text style={styles.tapHintText}>Tap to respond</Text>
            <Ionicons name="chevron-forward" size={14} color={Colors.primary} />
          </View>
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
  tagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
  },
  tagText: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
    color: Colors.primary,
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
  personText: {
    flexDirection: "row",
    gap: 2,
  },
  name: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  rating: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.mutedText,
  },
  price: {
    fontFamily: Fonts.extraBold,
    fontSize: 20,
    color: Colors.primary,
  },
  route: {
    gap: Spacing.sm,
  },
  routeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  routeText: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.darkGray,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: Spacing.xs,
  },
  meta: {
    gap: Spacing.sm,
    flexDirection: 'row',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaDistance: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.primary,
  },
  metaTime: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.mutedText,
  },
  tapHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  tapHintText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    color: Colors.primary,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.lg,
  },
  action: {
    alignItems: 'center',
    gap: 4,
  },
  accept: {
    width: 44,
    height: 44,
    borderRadius: 24,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  decline: {
    width: 44,
    height: 44,
    borderRadius: 24,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: '#e2e2e2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    fontFamily: Fonts.medium,
    fontSize: 11,
    color: Colors.mutedText,
  },
});
