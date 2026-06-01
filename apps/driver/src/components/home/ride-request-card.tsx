import { Ionicons } from '@expo/vector-icons';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { useAnimatedPress } from '@shedrives/ui/hooks/use-animated-press';

type Props = {
  name: string;
  rating: number;
  price: string;
  distanceMiles: string;
  etaMin: number;
  onAccept: () => void;
  onDecline: () => void;
};

export function RideRequestCard({
  name,
  rating,
  price,
  distanceMiles,
  etaMin,
  onAccept,
  onDecline,
}: Props) {
  const acceptPress = useAnimatedPress();
  const declinePress = useAnimatedPress();

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.person}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={20} color={Colors.primary} />
          </View>
          <View style={styles.nameRow}>
            <Text style={styles.name}>{name}</Text>
            <Text style={styles.rating}>{rating.toFixed(1)}</Text>
            <Ionicons name="star" size={12} color="#f5a623" />
          </View>
        </View>
        <Text style={styles.price}>{price}</Text>
      </View>

      <Text style={styles.meta}>
        {distanceMiles} km away ({etaMin} min)
      </Text>

      <View style={styles.buttons}>
        <Animated.View style={[styles.acceptWrap, acceptPress.style]}>
          <Pressable
            style={styles.accept}
            onPress={onAccept}
            onPressIn={acceptPress.onPressIn}
            onPressOut={acceptPress.onPressOut}>
            <Ionicons name="checkmark" size={16} color={Colors.white} />
            {/* <Text style={styles.acceptText}>Accept</Text> */}
          </Pressable>
        </Animated.View>
        <Animated.View style={declinePress.style}>
          <Pressable
            style={styles.decline}
            onPress={onDecline}
            onPressIn={declinePress.onPressIn}
            onPressOut={declinePress.onPressOut}
            hitSlop={6}>
            <Ionicons name="close" size={20} color={Colors.darkGray} />
          </Pressable>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.pillBackground,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: Radius.pill,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  name: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  rating: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
  },
  price: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.primary,
  },
  meta: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.mutedText,
  },
  buttons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  acceptWrap: {
    flex: 1,
  },
  accept: {
    width: 40,
    height: 40,
    // flexDirection: 'row',
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  acceptText: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.white,
  },
  decline: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: '#e2e2e2',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
