import { useState } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

type Props = TextInputProps & {
  label: string;
};

export function TextField({ label, style, onFocus, onBlur, editable, ...rest }: Props) {
  const [focused, setFocused] = useState(false);
  const disabled = editable === false;

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor="#bdbdbd"
        editable={editable}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[
          styles.input,
          focused && !disabled && styles.inputFocused,
          disabled && styles.inputDisabled,
          style,
        ]}
        {...rest}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: Spacing.sm,
  },
  label: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
  },
  input: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
    backgroundColor: Colors.inputBackground,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    borderRadius: Radius.md,
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.black,
  },
  inputFocused: {
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  inputDisabled: {
    backgroundColor: Colors.lightGray,
    borderColor: 'transparent',
    color: Colors.mutedText,
  },
});
