import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

type Props = {
  balance: number;
  onTopUp?: () => void;
};

function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`;
}

export function BalanceCard({ balance, onTopUp }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.content}>
        <Text style={styles.label}>Current Balance</Text>
        <Text style={styles.amount}>{formatNaira(balance)}</Text>
        <Pressable
          onPress={onTopUp}
          style={({ pressed }) => [styles.topUpButton, pressed && styles.pressed]}>
          <Ionicons name="add-circle-outline" size={18} color={Colors.primary} />
          <Text style={styles.topUpLabel}>Top up Wallet</Text>
        </Pressable>
      </View>
      <View style={styles.illustration}>
        <Ionicons name="wallet" size={88} color="rgba(255,255,255,0.22)" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: Colors.primary,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    overflow: 'hidden',
  },
  content: {
    flex: 1,
    gap: Spacing.sm,
  },
  label: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: 'rgba(255,255,255,0.85)',
  },
  amount: {
    fontFamily: Fonts.extraBold,
    fontSize: 32,
    color: Colors.white,
    marginBottom: Spacing.sm,
  },
  topUpButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 2,
    backgroundColor: Colors.white,
    borderRadius: Radius.pill,
  },
  pressed: {
    opacity: 0.9,
  },
  topUpLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.primary,
  },
  illustration: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingLeft: Spacing.md,
  },
});
