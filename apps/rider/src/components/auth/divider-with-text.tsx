import { StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';

type Props = {
  text: string;
};

export function DividerWithText({ text }: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.line} />
      <Text style={styles.text}>{text}</Text>
      <View style={styles.line} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.inputBorder,
  },
  text: {
    fontFamily: Fonts.medium,
    fontSize: 11,
    letterSpacing: 1,
    color: Colors.mutedText,
  },
});
