import { Ionicons } from '@expo/vector-icons';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '../../constants/theme';
import { useAnimatedPress } from '../../hooks/use-animated-press';

type Tone = 'primary' | 'danger';

type Props = {
  label: string;
  onPress?: () => void;
  leadingIcon?: React.ComponentProps<typeof Ionicons>['name'];
  fullWidth?: boolean;
  tone?: Tone;
};

export function OutlineButton({ label, onPress, leadingIcon, fullWidth, tone = 'primary' }: Props) {
  const color = tone === 'danger' ? Colors.danger : Colors.primary;
  const press = useAnimatedPress();

  return (
    <Animated.View style={[press.style, fullWidth && styles.fullWidth]}>
      <Pressable
        onPress={onPress}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        style={({ pressed }) => [
          styles.button,
          { borderColor: color },
          fullWidth && styles.fullWidth,
          pressed && styles.pressed,
        ]}>
        <View style={styles.inner}>
          {leadingIcon ? <Ionicons name={leadingIcon} size={18} color={color} /> : null}
          <Text style={[styles.label, { color }]}>{label}</Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md + 2,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    alignSelf: 'flex-start',
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  pressed: {
    opacity: 0.85,
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  label: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
  },
});
