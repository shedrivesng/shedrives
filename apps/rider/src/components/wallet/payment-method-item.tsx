import { Ionicons } from '@expo/vector-icons';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { useAnimatedPress } from '@shedrives/ui/hooks/use-animated-press';

type Props = {
  name: string;
  subtitle: string;
  isDefault?: boolean;
  onPress?: () => void;
};

export function PaymentMethodItem({ name, subtitle, isDefault, onPress }: Props) {
  const press = useAnimatedPress(0.98);

  return (
    <Animated.View style={press.style}>
      <Pressable
        onPress={onPress}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        style={styles.row}>
        <View style={styles.cardIcon}>
          <View style={styles.cardStrip} />
        </View>
        <View style={styles.text}>
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>
        {isDefault ? (
          <View style={styles.defaultChip}>
            <Text style={styles.defaultText}>DEFAULT</Text>
          </View>
        ) : null}
        <Ionicons name="chevron-forward" size={18} color={Colors.mutedText} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.lg,
    backgroundColor: Colors.authBackground,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#f0e6eb',
  },
  cardIcon: {
    width: 44,
    height: 32,
    borderRadius: 6,
    backgroundColor: Colors.darkGray,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  cardStrip: {
    height: 4,
    backgroundColor: '#3a3a3a',
    borderRadius: 1,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
  },
  defaultChip: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.sm,
  },
  defaultText: {
    fontFamily: Fonts.bold,
    fontSize: 9,
    color: Colors.mutedText,
    letterSpacing: 0.6,
  },
});
