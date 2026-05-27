import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

type Props = {
  onPress?: () => void;
};

export function SafetyBanner({ onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.banner, pressed && styles.pressed]}>
      <View style={styles.iconBox}>
        <Ionicons name="shield-checkmark" size={22} color={Colors.white} />
      </View>
      <View style={styles.text}>
        <Text style={styles.title}>Safety First</Text>
        <Text style={styles.subtitle}>Share your trip status with loved ones.</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={Colors.white} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.lg,
    backgroundColor: Colors.primary,
    borderRadius: Radius.lg,
  },
  pressed: {
    opacity: 0.92,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: Radius.sm,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.white,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.white,
    opacity: 0.9,
  },
});
