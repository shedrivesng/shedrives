import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, StyleSheet, Text, TextInput, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

type Props = {
  onValid: (digitsOnly: string) => void;
  autoFocus?: boolean;
};

type Status = 'idle' | 'validating' | 'valid';

const COUNTRY_CODE = '+234';
const NG_DIGIT_COUNT = 10;
const VALIDATION_DELAY_MS = 800;

function formatPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, NG_DIGIT_COUNT);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
  return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
}

function isValidNigerianNumber(digits: string): boolean {
  if (digits.length !== NG_DIGIT_COUNT) return false;
  const first = digits[0];
  return first === '7' || first === '8' || first === '9';
}

function FadeIn({ children }: { children: React.ReactNode }) {
  const opacity = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(opacity, {
      toValue: 1,
      duration: 220,
      useNativeDriver: true,
    }).start();
  }, [opacity]);
  return <Animated.View style={{ opacity }}>{children}</Animated.View>;
}

export function PhoneInput({ onValid, autoFocus }: Props) {
  const [text, setText] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [focused, setFocused] = useState(false);
  const onValidRef = useRef(onValid);
  onValidRef.current = onValid;

  const digits = text.replace(/\D/g, '');
  const isValidFormat = isValidNigerianNumber(digits);

  const handleChange = useCallback((value: string) => {
    setText(formatPhone(value));
  }, []);

  useEffect(() => {
    if (!isValidFormat) {
      setStatus('idle');
      return;
    }
    setStatus('validating');
    const t = setTimeout(() => {
      setStatus('valid');
      onValidRef.current(digits);
    }, VALIDATION_DELAY_MS);
    return () => clearTimeout(t);
  }, [isValidFormat, digits]);

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>Phone Number</Text>
      <View style={styles.row}>
        <View style={styles.codeBox}>
          <Text style={styles.codeText}>{COUNTRY_CODE}</Text>
        </View>
        <View style={[styles.inputBox, focused && styles.inputBoxFocused]}>
          <TextInput
            value={text}
            onChangeText={handleChange}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder="000 000 0000"
            placeholderTextColor="#bdbdbd"
            keyboardType="phone-pad"
            style={styles.input}
            autoFocus={autoFocus}
            maxLength={12}
          />
          {status === 'validating' ? (
            <FadeIn>
              <ActivityIndicator size="small" color={Colors.primary} />
            </FadeIn>
          ) : null}
          {status === 'valid' ? (
            <FadeIn>
              <Ionicons name="checkmark-circle" size={22} color={Colors.success} />
            </FadeIn>
          ) : null}
        </View>
      </View>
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
  row: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  codeBox: {
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.inputBackground,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 70,
  },
  codeText: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.black,
  },
  inputBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
    backgroundColor: Colors.inputBackground,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    borderRadius: Radius.md,
    gap: Spacing.sm,
  },
  inputBoxFocused: {
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  input: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.black,
    padding: 0,
  },
});
