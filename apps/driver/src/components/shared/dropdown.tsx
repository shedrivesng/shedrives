import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

type Props = {
  value: string;
  options: readonly string[];
  onChange: (next: string) => void;
  placeholder?: string;
  style?: any;
};

// Reusable dropdown that drops below the input instead of a centered modal
export function Dropdown({ value, options, onChange, placeholder = 'Select', style }: Props) {
  const [open, setOpen] = useState(false);

  const handleSelect = (opt: string) => {
    Haptics.selectionAsync();
    onChange(opt);
    setOpen(false);
  };

  return (
    <View style={[styles.container, style]}>
      <Pressable style={[styles.trigger, open && styles.triggerOpen]} onPress={() => setOpen(!open)}>
        <Text style={[styles.triggerText, !value && styles.triggerPlaceholder]}>
          {value || placeholder}
        </Text>
        <Ionicons name={open ? "chevron-up" : "chevron-down"} size={18} color={Colors.mutedText} />
      </Pressable>

      {open && (
        <View style={styles.sheet}>
          <ScrollView
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator
            style={styles.sheetScroll}>
            {options.map((opt) => {
              const selected = opt === value;
              return (
                <Pressable
                  key={opt}
                  style={[styles.option, selected && styles.optionSelected]}
                  onPress={() => handleSelect(opt)}>
                  <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
                    {opt}
                  </Text>
                  {selected ? (
                    <Ionicons name="checkmark" size={18} color={Colors.primary} />
                  ) : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    // zIndex: 1000,
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.inputBackground,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
  },
  triggerOpen: {
    borderColor: Colors.primary,
  },
  triggerText: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.black,
  },
  triggerPlaceholder: {
    color: Colors.mutedText,
  },
  sheet: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    marginTop: 4,
    maxHeight: 280,
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    paddingVertical: Spacing.sm,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    zIndex: 1000,
    overflow: 'hidden',
  },
  sheetScroll: {
    maxHeight: 280,
    zIndex: 20,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: 12,
  },
  optionSelected: {
    backgroundColor: Colors.pillBackground,
  },
  optionText: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.black,
  },
  optionTextSelected: {
    fontFamily: Fonts.semiBold,
    color: Colors.primary,
  },
});
