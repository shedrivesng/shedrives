import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '../../constants/theme';
import { useAnimatedPress } from '../../hooks/use-animated-press';

type Props = {
  label: string;
  onPress: () => void;
  trailingIcon?: React.ReactNode;
  disabled?: boolean;
};

export function PrimaryButton({ label, onPress, trailingIcon, disabled }: Props) {
  const press = useAnimatedPress();

  return (
    <Animated.View style={press.style}>
      <Pressable
        onPress={onPress}
        disabled={disabled}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        style={({ pressed }) => [
          styles.button,
          disabled && styles.disabled,
          pressed && !disabled && styles.pressed,
        ]}>
        <View style={styles.inner}>
          <Text style={styles.label}>{label}</Text>
          {trailingIcon ? <View style={styles.icon}>{trailingIcon}</View> : null}
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.lg + 2,
    paddingHorizontal: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.9,
  },
  disabled: {
    opacity: 0.4,
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  label: {
    color: Colors.white,
    fontFamily: Fonts.semiBold,
    fontSize: 16,
  },
  icon: {
    marginLeft: Spacing.xs,
  },
});
