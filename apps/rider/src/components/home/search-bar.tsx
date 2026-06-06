import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

type Props = {
  onPress?: () => void;
  // Calendar icon — opens the schedule-a-ride flow.
  onSchedulePress?: () => void;
};

export function SearchBar({ onPress, onSchedulePress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.bar, pressed && styles.pressed]}>
      <Ionicons name="search" size={18} color={Colors.primary} />
      <Text style={styles.placeholder}>Where to?</Text>
      <View style={styles.divider} />
      <Pressable onPress={onSchedulePress} hitSlop={8}>
        <Ionicons name="calendar-outline" size={20} color={Colors.primary} />
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 14,
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 2,
  },
  pressed: {
    opacity: 0.9,
  },
  placeholder: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.mutedText,
  },
  divider: {
    width: 1,
    height: 18,
    backgroundColor: Colors.inputBorder,
  },
});
