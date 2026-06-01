import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

type Props = {
  label: string;
  value: string;
  badge?: string;
  badgeTone?: 'danger' | 'warning' | 'success';
  locked?: boolean;
  onPress?: () => void;
};

const BADGE_COLORS = {
  danger: { bg: Colors.danger, fg: Colors.white },
  warning: { bg: '#fef3c7', fg: '#92400e' },
  success: { bg: '#dcfce7', fg: '#166534' },
};

export function DriverMetricCard({ label, value, badge, badgeTone = 'warning', locked, onPress }: Props) {
  const badgePalette = BADGE_COLORS[badgeTone];

  return (
    <Pressable onPress={onPress} style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.label}>{label}</Text>
        <Ionicons name="chevron-forward" size={16} color={Colors.mutedText} />
      </View>
      {locked ? (
        <View style={styles.lockedRow}>
          <Ionicons name="lock-closed" size={14} color={Colors.danger} />
          <Text style={styles.lockedText}>{value}</Text>
        </View>
      ) : (
        <Text style={styles.value}>{value}</Text>
      )}
      {badge ? (
        <View style={[styles.badge, { backgroundColor: badgePalette.bg }]}>
          <Text style={[styles.badgeText, { color: badgePalette.fg }]}>{badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: Colors.white,
    borderColor: '#eee',
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.xs,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.mutedText,
  },
  value: {
    fontFamily: Fonts.extraBold,
    fontSize: 24,
    color: Colors.black,
  },
  lockedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  lockedText: {
    fontFamily: Fonts.extraBold,
    fontSize: 18,
    color: Colors.black,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    marginTop: Spacing.xs,
  },
  badgeText: {
    fontFamily: Fonts.bold,
    fontSize: 12,
  },
});
