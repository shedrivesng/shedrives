import { Ionicons } from '@expo/vector-icons';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { GoogleIcon } from '@/components/auth/google-icon';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { useAnimatedPress } from '@shedrives/ui/hooks/use-animated-press';

type Provider = 'google' | 'apple';

type Props = {
  provider: Provider;
  onPress: () => void;
};

const labels: Record<Provider, string> = {
  google: 'Google',
  apple: 'Apple',
};

export function SocialButton({ provider, onPress }: Props) {
  const press = useAnimatedPress();

  return (
    <Animated.View style={[press.style, styles.wrap]}>
      <Pressable
        onPress={onPress}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
        <View style={styles.iconWrap}>
          {provider === 'google' ? (
            <GoogleIcon size={20} />
          ) : (
            <Ionicons name="logo-apple" size={20} color={Colors.black} />
          )}
        </View>
        <Text style={styles.label}>{labels[provider]}</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: 14,
    paddingHorizontal: Spacing.lg,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    borderRadius: Radius.md,
  },
  pressed: {
    opacity: 0.85,
  },
  iconWrap: {
    width: 22,
    alignItems: 'center',
  },
  label: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.black,
  },
});
