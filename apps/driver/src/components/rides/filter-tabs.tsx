import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

import type { RideFilter } from '@/data/rides';

type Props = {
  value: RideFilter;
  onChange: (next: RideFilter) => void;
};

const OPTIONS: { value: RideFilter; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'weekly', label: 'Weekly' },
];

export function FilterTabs({ value, onChange }: Props) {
  return (
    <View style={styles.row}>
      {OPTIONS.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            style={[styles.chip, active ? styles.chipActive : styles.chipInactive]}>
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
