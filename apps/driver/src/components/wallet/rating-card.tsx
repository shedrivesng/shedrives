import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

type Props = {
  rating: number;
  badge?: string;
};

export function RatingCard({ rating, badge }: Props) {
  return (
    <View style={styles.card}>
      <Ionicons name="star" size={20} color={Colors.primary} />
      <Text style={styles.label}>Rating</Text>
      <View style={styles.valueRow}>
        <Text style={styles.value}>{rating.toFixed(2)}</Text>
        {badge ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  label: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  value: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.black,
  },
  badge: {
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
  },
  badgeText: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    letterSpacing: 0.5,
    color: Colors.primary,
  },
});
