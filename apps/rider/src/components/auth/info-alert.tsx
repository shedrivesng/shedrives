import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

type Props = {
  text: string;
};

export function InfoAlert({ text }: Props) {
  return (
    <View style={styles.alert}>
      <View style={styles.iconWrap}>
        <Ionicons name="shield-checkmark" size={18} color={Colors.primary} />
      </View>
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  alert: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.md,
    padding: Spacing.lg,
  },
  iconWrap: {
    paddingTop: 2,
  },
  text: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.mutedText,
  },
});
