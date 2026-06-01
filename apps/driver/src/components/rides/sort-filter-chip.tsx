import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

type Props = {
  label: string;
  active: boolean;
  // Direction arrow shown only when the chip is the active sort.
  direction?: 'asc' | 'desc';
  onPress: () => void;
};

export function SortFilterChip({ label, active, direction = 'asc', onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, active && styles.chipActive]}
      hitSlop={4}>
      <View style={styles.inner}>
        <Text style={[styles.text, active && styles.textActive]}>{label}</Text>
        <Ionicons
          name={active ? (direction === 'asc' ? 'arrow-up' : 'arrow-down') : 'swap-vertical'}
          size={14}
          color={active ? Colors.primary : Colors.darkGray}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: '#e2e2e2',
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    backgroundColor: Colors.white,
    height: 35,
  },
  chipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.pillBackground,
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  text: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.darkGray,
  },
  textActive: {
    color: Colors.primary,
  },
});
