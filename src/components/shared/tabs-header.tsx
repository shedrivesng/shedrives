import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Spacing } from '@/constants/theme';

type Props = {
  title: string;
  onBack?: () => void;
  onSos?: () => void;
  showBack?: boolean;
  showSos?: boolean;
  rightSlot?: React.ReactNode;
};

export function TabsHeader({
  title,
  onBack,
  onSos,
  showBack = false,
  showSos = true,
  rightSlot,
}: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.leftGroup}>
        {showBack ? (
          <Pressable onPress={onBack} hitSlop={10} style={styles.iconButton}>
            <Ionicons name="chevron-back" size={24} color={Colors.black} />
          </Pressable>
        ) : null}
        <Text style={styles.title}>{title}</Text>
      </View>
      {rightSlot ? (
        rightSlot
      ) : showSos ? (
        <Pressable onPress={onSos} hitSlop={10} style={styles.iconButton}>
          <Text style={styles.asterisk}>✱</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  iconButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 24,
    color: Colors.black,
  },
  asterisk: {
    fontFamily: Fonts.extraBold,
    fontSize: 22,
    color: Colors.primary,
    lineHeight: 22,
  },
});
