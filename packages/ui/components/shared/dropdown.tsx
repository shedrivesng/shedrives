import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Fonts, Radius, Spacing } from '../../constants/theme';

type Props = {
  value: string;
  options: readonly string[];
  onChange: (next: string) => void;
  placeholder?: string;
  style?: any;
};

// Reusable dropdown shared by both apps. The option list lives in a Modal bottom
// sheet rather than an absolutely-positioned in-flow sheet: the old in-flow
// version got "stuck" near the bottom of forms because it was clipped by the
// parent ScrollView's bounds and its own scroll fought the page scroll. A Modal
// can't be clipped and owns its own scroll, so the full list is always reachable.
export function Dropdown({ value, options, onChange, placeholder = 'Select', style }: Props) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();

  const handleSelect = (opt: string) => {
    Haptics.selectionAsync();
    onChange(opt);
    setOpen(false);
  };

  return (
    <View style={[styles.container, style]}>
      <Pressable style={[styles.trigger, open && styles.triggerOpen]} onPress={() => setOpen(true)}>
        <Text style={[styles.triggerText, !value && styles.triggerPlaceholder]}>
          {value || placeholder}
        </Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.mutedText} />
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          {/* Inner Pressable claims the touch responder so taps on the sheet
              itself don't fall through to the backdrop and close it. */}
          <Pressable style={[styles.sheet, { paddingBottom: insets.bottom + Spacing.sm }]}>
            <View style={styles.handle} />
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator>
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
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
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
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '70%',
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingTop: Spacing.sm,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.inputBorder,
    marginBottom: Spacing.sm,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingVertical: 14,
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
