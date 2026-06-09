import { ActivityIndicator, Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '../../constants/theme';
import { useAnimatedPress } from '../../hooks/use-animated-press';

type Props = {
  label: string;
  onPress: () => void;
  leadingIcon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
  disabled?: boolean;
  // Shows a spinner in place of the label and blocks presses while a request is
  // in flight (e.g. sending or verifying an OTP).
  loading?: boolean;
  variant?: 'primary' | 'secondary';
};

export function PrimaryButton({ label, onPress, leadingIcon, trailingIcon, disabled, loading, variant = 'primary' }: Props) {
  const press = useAnimatedPress();

  const isSecondary = variant === 'secondary';
  const isBlocked = disabled || loading;

  return (
    <Animated.View style={press.style}>
      <Pressable
        onPress={onPress}
        disabled={isBlocked}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        style={({ pressed }) => [
          styles.button,
          isSecondary && styles.buttonSecondary,
          isBlocked && styles.disabled,
          pressed && !isBlocked && styles.pressed,
        ]}>
        <View style={styles.inner}>
          {loading ? (
            <ActivityIndicator color={isSecondary ? Colors.black : Colors.white} />
          ) : (
            <>
              {leadingIcon ? <View style={styles.iconLeft}>{leadingIcon}</View> : null}
              <Text style={[styles.label, isSecondary && styles.labelSecondary]}>{label}</Text>
              {trailingIcon ? <View style={styles.iconRight}>{trailingIcon}</View> : null}
            </>
          )}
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
  buttonSecondary: {
    backgroundColor: '#F0F0F0',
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
  labelSecondary: {
    color: Colors.black,
  },
  iconLeft: {
    marginRight: Spacing.xs,
  },
  iconRight: {
    marginLeft: Spacing.xs,
  },
});
