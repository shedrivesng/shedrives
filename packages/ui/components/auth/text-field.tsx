import { useState } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '../../constants/theme';

type Props = TextInputProps & {
  label?: string;
  required?: boolean;
};

export function TextField({ label, required, style, onFocus, onBlur, editable, ...rest }: Props) {
  const [focused, setFocused] = useState(false);
  const disabled = editable === false;

  return (
    <View style={styles.wrap}>
      {label ? (
        <Text style={styles.label}>
          {label}
          {required ? <Text style={styles.requiredMark}> *</Text> : null}
        </Text>
      ) : null}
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
    gap: Spacing.xs,
  },
  label: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
  },
  requiredMark: {
    color: '#ef4444',
    fontFamily: Fonts.bold,
  },
  input: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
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
