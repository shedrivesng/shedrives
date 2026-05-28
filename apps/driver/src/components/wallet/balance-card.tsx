import { Ionicons } from '@expo/vector-icons';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { useAnimatedPress } from '@shedrives/ui/hooks/use-animated-press';

import { formatNaira } from '@/data/wallet';

type Props = {
  balance: number;
  onWithdraw?: () => void;
};

export function BalanceCard({ balance, onWithdraw }: Props) {
  const press = useAnimatedPress();

  return (
    <View style={styles.card}>
      <View style={styles.glow} />

      <Text style={styles.label}>TOTAL BALANCE</Text>
      <Text style={styles.amount}>{formatNaira(balance)}</Text>

      <Animated.View style={press.style}>
        <Pressable
          style={styles.withdraw}
          onPress={onWithdraw}
          onPressIn={press.onPressIn}
          onPressOut={press.onPressOut}>
          <Ionicons name="card-outline" size={18} color={Colors.primaryDark} />
          <Text style={styles.withdrawText}>Withdraw</Text>
        </Pressable>
      </Animated.View>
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
  label: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    letterSpacing: 1,
    color: 'rgba(255,255,255,0.85)',
  },
  amount: {
    fontFamily: Fonts.extraBold,
    fontSize: 36,
    color: Colors.white,
    marginBottom: Spacing.md,
  },
  withdraw: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.white,
    borderRadius: Radius.pill,
    paddingVertical: 14,
  },
  withdrawText: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.primaryDark,
  },
});
