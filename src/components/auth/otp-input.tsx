import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Colors, Fonts, Radius } from '@/constants/theme';

type Props = {
  length?: number;
  value: string;
  onChange: (next: string) => void;
  autoFocus?: boolean;
};

export function OtpInput({ length = 6, value, onChange, autoFocus }: Props) {
  const inputRef = useRef<TextInput>(null);
  const [focused, setFocused] = useState(false);

  const handleChange = (raw: string) => {
    const digitsOnly = raw.replace(/\D/g, '').slice(0, length);
    onChange(digitsOnly);
  };

  const focusInput = () => inputRef.current?.focus();

  return (
    <Pressable onPress={focusInput} style={styles.wrap}>
      <View style={styles.boxes}>
        {Array.from({ length }).map((_, i) => {
          const char = value[i] ?? '';
          const isActive = focused && i === value.length;
          return (
            <View
              key={i}
              style={[styles.box, isActive && styles.boxActive, char && styles.boxFilled]}>
              <Text style={styles.char}>{char}</Text>
            </View>
          );
        })}
      </View>
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={handleChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        maxLength={length}
        autoFocus={autoFocus}
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        style={styles.hiddenInput}
        caretHidden
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
  },
  boxes: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  box: {
    flex: 1,
    aspectRatio: 1,
    maxWidth: 56,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.inputBackground,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    borderRadius: Radius.md,
  },
  boxActive: {
    borderColor: Colors.primary,
    borderWidth: 2,
  },
  boxFilled: {
    borderColor: Colors.primary,
  },
  char: {
    fontFamily: Fonts.bold,
    fontSize: 22,
    color: Colors.black,
  },
  hiddenInput: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    opacity: 0,
    fontSize: 1,
  },
});
