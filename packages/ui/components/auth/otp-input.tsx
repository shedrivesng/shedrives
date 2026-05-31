import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Colors, Fonts, Radius } from '../../constants/theme';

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
          return <Box key={i} char={char} isActive={isActive} />;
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

type BoxProps = { char: string; isActive: boolean };

function Box({ char, isActive }: BoxProps) {
  const filled = char.length > 0;
  const scale = useRef(new Animated.Value(1)).current;
  const cursorOpacity = useRef(new Animated.Value(1)).current;
  const prevFilledRef = useRef(filled);

  useEffect(() => {
    if (filled && !prevFilledRef.current) {
      scale.setValue(1.15);
      Animated.spring(scale, {
        toValue: 1,
        useNativeDriver: true,
        speed: 18,
        bounciness: 10,
      }).start();
    }
    prevFilledRef.current = filled;
  }, [filled, scale]);

  useEffect(() => {
    if (isActive && !filled) {
      cursorOpacity.setValue(1);
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(cursorOpacity, {
            toValue: 0,
            duration: 530,
            useNativeDriver: true,
          }),
          Animated.timing(cursorOpacity, {
            toValue: 1,
            duration: 530,
            useNativeDriver: true,
          }),
        ])
      );
      loop.start();
      return () => loop.stop();
    }
    return undefined;
  }, [isActive, filled, cursorOpacity]);

  return (
    <Animated.View
      style={[
        styles.box,
        isActive && styles.boxActive,
        filled && styles.boxFilled,
        { transform: [{ scale }] },
      ]}>
      {filled ? (
        <Text style={styles.char}>{char}</Text>
      ) : isActive ? (
        <Animated.View style={[styles.cursor, { opacity: cursorOpacity }]} />
      ) : null}
    </Animated.View>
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
  cursor: {
    width: 2,
    height: 26,
    borderRadius: 1,
    backgroundColor: Colors.primary,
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
