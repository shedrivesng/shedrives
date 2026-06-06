import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Spacing } from '../../constants/theme';

type Props = {
  promptText: string;
  linkText: string;
  onLinkPress: () => void;
  showLegal?: boolean;
};

export function FormFooter({ promptText, linkText, onLinkPress, showLegal = true }: Props) {
  return (
    <View style={styles.wrap}>
      <View style={styles.promptRow}>
        <Text style={styles.promptText}>{promptText}</Text>
        <Pressable onPress={onLinkPress} hitSlop={8}>
          <Text style={styles.linkText}>{linkText}</Text>
        </Pressable>
      </View>
      {/* {showLegal ? (
        <View style={styles.legalRow}>
          <Text style={styles.legalLink}>Privacy Policy</Text>
          <View style={styles.dot} />
          <Text style={styles.legalLink}>Terms of Service</Text>
        </View>
      ) : null} */}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: Spacing.md,
    alignItems: 'center',
  },
  promptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  promptText: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.mutedText,
  },
  linkText: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.primary,
  },
  legalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  legalLink: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: Colors.primary,
  },
});
