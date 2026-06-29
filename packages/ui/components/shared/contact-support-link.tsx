import { Linking, Pressable, StyleSheet, Text } from 'react-native';

import { Colors, Fonts, Spacing } from '../../constants/theme';
import { SUPPORT } from '../../data/support';

// A small, unobtrusive "Need help? Contact support" line for the onboarding /
// welcome screens — tapping it opens the user's mail app to the support inbox.
// Shared so both apps read identically. Keep it subtle: it sits at the very
// bottom and must not compete with the primary call-to-action above it.
export function ContactSupportLink() {
  return (
    <Pressable
      onPress={() => Linking.openURL(`mailto:${SUPPORT.email}`)}
      hitSlop={8}
      style={styles.wrap}>
      <Text style={styles.text}>
        Need help? <Text style={styles.link}>Contact support</Text>
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  text: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
  },
  link: {
    fontFamily: Fonts.semiBold,
    color: Colors.primary,
  },
});
