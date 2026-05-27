import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

type Variant = 'light' | 'pink';

type Props = {
  title: string;
  subtitle: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  variant?: Variant;
  onPress?: () => void;
};

export function PromoCard({ title, subtitle, icon, variant = 'light', onPress }: Props) {
  const isPink = variant === 'pink';

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        isPink ? styles.cardPink : styles.cardLight,
        pressed && styles.pressed,
      ]}>
      <View style={styles.text}>
        <Text style={[styles.title, isPink && styles.titlePink]}>{title}</Text>
        <Text style={[styles.subtitle, isPink && styles.subtitlePink]}>{subtitle}</Text>
      </View>
      <View style={[styles.iconCircle, isPink && styles.iconCirclePink]}>
        <Ionicons name={icon} size={18} color={isPink ? Colors.white : Colors.primary} />
      </View>
    </Pressable>
  );
}

const CARD_WIDTH = 240;

const styles = StyleSheet.create({
  card: {
    width: CARD_WIDTH,
    minHeight: 110,
    padding: Spacing.lg,
    borderRadius: Radius.md,
    justifyContent: 'space-between',
  },
  cardLight: {
    backgroundColor: Colors.lightGray,
  },
  cardPink: {
    backgroundColor: Colors.pillBackground,
  },
  pressed: {
    opacity: 0.92,
  },
  text: {
    gap: 2,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  titlePink: {
    color: Colors.primary,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
    marginTop: 2,
  },
  subtitlePink: {
    color: Colors.darkGray,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-end',
  },
  iconCirclePink: {
    backgroundColor: Colors.primary,
  },
});
