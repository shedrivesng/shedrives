import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';

export type RideFilter = 'all' | 'recent' | 'cancelled';

type Option = { value: RideFilter; label: string };

const OPTIONS: Option[] = [
  { value: 'all', label: 'All' },
  { value: 'recent', label: 'Recent' },
  { value: 'cancelled', label: 'Cancelled' },
];

type Props = {
  value: RideFilter;
  onChange: (next: RideFilter) => void;
};

export function FilterChips({ value, onChange }: Props) {
  return (
    <View style={styles.row}>
      {OPTIONS.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            style={({ pressed }) => [
              styles.chip,
              active ? styles.chipActive : styles.chipInactive,
              pressed && !active && styles.pressed,
            ]}>
            <Text style={[styles.label, active ? styles.labelActive : styles.labelInactive]}>
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  chip: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.pill,
  },
  chipActive: {
    backgroundColor: Colors.primary,
  },
  chipInactive: {
    backgroundColor: Colors.lightGray,
  },
  pressed: {
    opacity: 0.7,
  },
  label: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
  },
  labelActive: {
    color: Colors.white,
  },
  labelInactive: {
    color: Colors.mutedText,
  },
});
