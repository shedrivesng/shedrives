import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

type IoniconName = ComponentProps<typeof Ionicons>['name'];
type Tone = 'warning' | 'info' | 'reward';

const TONE_COLORS: Record<Tone, { bg: string; fg: string }> = {
  warning: { bg: '#fef3c7', fg: '#d97706' },
  info: { bg: '#e0e7ff', fg: '#4f46e5' },
  reward: { bg: '#dcfce7', fg: '#16a34a' },
};

type Props = {
  icon: IoniconName;
  title: string;
  subtitle: string;
  tone?: Tone;
  onPress?: () => void;
};

export function AlertCard({ icon, title, subtitle, tone = 'info', onPress }: Props) {
  const palette = TONE_COLORS[tone];

  return (
    <Pressable onPress={onPress} style={styles.card}>
      <View style={[styles.iconCircle, { backgroundColor: palette.bg }]}>
        <Ionicons name={icon} size={20} color={palette.fg} />
      </View>
      <View style={styles.text}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.white,
    borderColor: '#eee',
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.md,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
    lineHeight: 18,
  },
});
