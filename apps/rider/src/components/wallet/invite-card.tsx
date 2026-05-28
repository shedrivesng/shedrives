import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

type Props = {
  onInvite?: () => void;
};

export function InviteCard({ onInvite }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Invite a friend</Text>
      <Text style={styles.description}>
        Get ₦100 in credits for every woman you refer to SheDrives.
      </Text>
      <Pressable
        onPress={onInvite}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
        <Text style={styles.buttonLabel}>Invite Now</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.md,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.primary,
  },
  description: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.mutedText,
  },
  button: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    backgroundColor: 'transparent',
  },
  pressed: {
    opacity: 0.7,
  },
  buttonLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.primary,
  },
});
