import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

// 'both' means no gender filter; 'female'/'male' narrow the list.
export type GenderFilter = 'both' | 'female' | 'male';

const OPTIONS: { id: GenderFilter; label: string }[] = [
  { id: 'female', label: 'Female' },
  { id: 'male', label: 'Male' },
  { id: 'both', label: 'Both' },
];

const LABELS: Record<GenderFilter, string> = { both: 'Both', female: 'Female', male: 'Male' };

type Props = {
  value: GenderFilter;
  onChange: (next: GenderFilter) => void;
};

// Compact text dropdown chip for filtering ride requests by rider gender.
export function GenderFilterChip({ value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const highlighted = open || value !== 'both';

  const select = (next: GenderFilter) => {
    Haptics.selectionAsync();
    onChange(next);
    setOpen(false);
  };

  return (
    <View style={styles.wrap}>
      <Pressable
        style={[styles.chip, highlighted && styles.chipActive]}
        onPress={() => setOpen((o) => !o)}
        hitSlop={4}>
        <Ionicons name="person" size={13} color={highlighted ? Colors.primary : Colors.darkGray} />
        <Text style={[styles.text, highlighted && styles.textActive]}>{LABELS[value]}</Text>
        <Ionicons
          name={open ? 'chevron-up' : 'chevron-down'}
          size={14}
          color={highlighted ? Colors.primary : Colors.darkGray}
        />
      </Pressable>

      {open ? (
        <View style={styles.menu}>
          {OPTIONS.map((opt) => {
            const selected = opt.id === value;
            return (
              <Pressable
                key={opt.id}
                style={[styles.option, selected && styles.optionSelected]}
                onPress={() => select(opt.id)}>
                <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
                  {opt.label}
                </Text>
                {selected ? <Ionicons name="checkmark" size={16} color={Colors.primary} /> : null}
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
    zIndex: 1000,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 35,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: '#e2e2e2',
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing.md,
  },
  chipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.pillBackground,
  },
  text: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.darkGray,
  },
  textActive: {
    color: Colors.primary,
  },
  menu: {
    position: 'absolute',
    top: '100%',
    right: 0,
    marginTop: 6,
    minWidth: 140,
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    paddingVertical: Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 4,
    zIndex: 1000,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
  },
  optionSelected: {
    backgroundColor: Colors.pillBackground,
  },
  optionText: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.black,
  },
  optionTextSelected: {
    fontFamily: Fonts.semiBold,
    color: Colors.primary,
  },
});
