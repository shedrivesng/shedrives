import { Pressable, StyleSheet, Text } from 'react-native';

import { Colors, Fonts } from '@/constants/theme';

type Props = {
  onPress?: () => void;
};

export function SosButton({ onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={12}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <Text style={styles.asterisk}>✱</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  asterisk: {
    fontFamily: Fonts.extraBold,
    fontSize: 28,
    color: Colors.primary,
    lineHeight: 28,
  },
});
