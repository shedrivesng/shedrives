import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';

type Props = {
  isFinal: boolean;
  onSkip: () => void;
};

export function OnboardingHeader({ isFinal, onSkip }: Props) {
  const actionColor = isFinal ? Colors.primary : Colors.white;
  const actionFont = isFinal ? Fonts.bold : Fonts.medium;

  return (
    <View style={styles.row}>
      <Text style={styles.logo}>SheDrives</Text>
      <Pressable onPress={onSkip} hitSlop={12}>
        <Text style={[styles.action, { color: actionColor, fontFamily: actionFont }]}>
          {isFinal ? 'Finish' : 'Skip'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  logo: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    letterSpacing: -0.2,
    color: Colors.primary,
  },
  action: {
    fontSize: 16,
  },
});
