import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Fonts, Radius, Spacing } from '../../constants/theme';

type Props = {
  value: string;
  options: readonly string[];
  onChange: (next: string) => void;
  placeholder?: string;
  style?: any;
  // Show a filter box at the top of the sheet. Good for long lists (car makes/
  // models). Off by default so short pickers (year, color) stay tap-only.
  searchable?: boolean;
  // Let the driver commit whatever they typed even if it isn't in the list, so
  // a car we didn't pre-load never blocks sign-up. Pairs with `searchable`.
  allowCustom?: boolean;
  searchPlaceholder?: string;
};

// Reusable dropdown shared by both apps. The option list lives in a Modal bottom
// sheet rather than an absolutely-positioned in-flow sheet: the old in-flow
// version got "stuck" near the bottom of forms because it was clipped by the
// parent ScrollView's bounds and its own scroll fought the page scroll. A Modal
// can't be clipped and owns its own scroll, so the full list is always reachable.
export function Dropdown({
  value,
  options,
  onChange,
  placeholder = 'Select',
  style,
  searchable = false,
  allowCustom = false,
  searchPlaceholder = 'Search or type your own',
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const insets = useSafeAreaInsets();

  const close = () => {
    setOpen(false);
    setQuery('');
  };

  const handleSelect = (opt: string) => {
    Haptics.selectionAsync();
    onChange(opt);
    close();
  };

  const q = query.trim();
  const filtered = useMemo(() => {
    if (!searchable || q === '') return options;
    const lower = q.toLowerCase();
    return options.filter((o) => o.toLowerCase().includes(lower));
  }, [searchable, q, options]);

  // Offer the typed text as its own choice when it isn't already an option.
  const showCustom =
    allowCustom && q !== '' && !options.some((o) => o.toLowerCase() === q.toLowerCase());

  return (
    <View style={[styles.container, style]}>
      <Pressable style={[styles.trigger, open && styles.triggerOpen]} onPress={() => setOpen(true)}>
        <Text style={[styles.triggerText, !value && styles.triggerPlaceholder]} numberOfLines={1}>
          {value || placeholder}
        </Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.mutedText} />
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
        {/* Lift the sheet above the keyboard so the search box stays visible,
            even for a short option list where the sheet sits low. */}
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <Pressable style={styles.backdrop} onPress={close}>
            {/* Inner Pressable claims the touch responder so taps on the sheet
                itself don't fall through to the backdrop and close it. */}
            <Pressable style={[styles.sheet, { paddingBottom: insets.bottom + Spacing.sm }]}>
              <View style={styles.handle} />

              {searchable ? (
                <TextInput
                  style={styles.search}
                  value={query}
                  onChangeText={setQuery}
                  placeholder={searchPlaceholder}
                  placeholderTextColor={Colors.mutedText}
                  autoCorrect={false}
                  returnKeyType="done"
                />
              ) : null}

              <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator>
                {showCustom ? (
                  <Pressable style={styles.option} onPress={() => handleSelect(q)}>
                    <Text style={styles.optionText} numberOfLines={1}>
                      Use “{q}”
                    </Text>
                    <Ionicons name="add" size={18} color={Colors.primary} />
                  </Pressable>
                ) : null}

                {filtered.map((opt) => {
                  const selected = opt === value;
                  return (
                    <Pressable
                      key={opt}
                      style={[styles.option, selected && styles.optionSelected]}
                      onPress={() => handleSelect(opt)}>
                      <Text
                        style={[styles.optionText, selected && styles.optionTextSelected]}
                        numberOfLines={1}>
                        {opt}
                      </Text>
                      {selected ? (
                        <Ionicons name="checkmark" size={18} color={Colors.primary} />
                      ) : null}
                    </Pressable>
                  );
                })}

                {filtered.length === 0 && !showCustom ? (
                  <Text style={styles.empty}>No matches — type to add your own</Text>
                ) : null}
              </ScrollView>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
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
    flex: 1,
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
  search: {
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.sm,
    backgroundColor: Colors.inputBackground,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Platform.OS === 'ios' ? 12 : 8,
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.black,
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
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.black,
  },
  optionTextSelected: {
    fontFamily: Fonts.semiBold,
    color: Colors.primary,
  },
  empty: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.mutedText,
    textAlign: 'center',
    paddingVertical: Spacing.lg,
  },
});
