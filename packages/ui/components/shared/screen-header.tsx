import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Spacing } from '../../constants/theme';

type Props = {
  title: string;
  // If provided, renders a back arrow that calls onBack. Sub-pages should pass this.
  // Main tab pages should omit it.
  onBack?: () => void;
  rightSlot?: React.ReactNode;
};

export function ScreenHeader({ title, onBack, rightSlot }: Props) {
  return (
    <View style={styles.row}>
      {onBack ? (
        <Pressable onPress={onBack} hitSlop={12} style={styles.backBtn}>
          <Ionicons name="chevron-back-outline" size={22} color={Colors.black} />
        </Pressable>
      ) : null}
      <Text style={styles.title}>{title}</Text>
      <View style={styles.rightSlot}>{rightSlot}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
  },
  backBtn: {
    padding: 4,
  },
  title: {
    flex: 1,
    fontFamily: Fonts.extraBold,
    fontSize: 24,
    color: Colors.black,
  },
  rightSlot: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
