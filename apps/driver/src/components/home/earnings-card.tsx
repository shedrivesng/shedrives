import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

type Props = {
  earnings: string;
  totalRides: number;
  activeTime: string;
};

export function EarningsCard({ earnings, totalRides, activeTime }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.glow} />

      <View style={styles.topRow}>
        <Text style={styles.label}>Today&apos;s Earnings</Text>
        <View style={styles.iconBox}>
          <Ionicons name="card-outline" size={20} color={Colors.white} />
        </View>
      </View>

      <Text style={styles.amount}>{earnings}</Text>

      <View style={styles.divider} />

      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>Total Rides</Text>
          <Text style={styles.statValue}>{totalRides}</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>Active Time</Text>
          <Text style={styles.statValue}>{activeTime}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.primaryDark,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    gap: Spacing.sm,
    overflow: 'hidden',
  },
  glow: {
    position: 'absolute',
    top: -70,
    right: -50,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  amount: {
    fontFamily: Fonts.extraBold,
    fontSize: 38,
    color: Colors.white,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.12)',
    marginVertical: Spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
  },
  stat: {
    flex: 1,
    gap: 4,
  },
  statLabel: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: 'rgba(255,255,255,0.6)',
  },
  statValue: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.white,
  },
});
