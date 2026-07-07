import { Ionicons } from '@expo/vector-icons';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { GoogleIcon } from './google-icon';
import { Colors, Fonts, Radius, Shadows, Spacing } from '../../constants/theme';
import { useAnimatedPress } from '../../hooks/use-animated-press';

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
    // Subtle lift matching the app's cards (soft, not a heavy drop shadow).
    ...Shadows.card,
  },
  pressed: {
    opacity: 0.9,
    // Press it "into" the surface: flatten the shadow on tap.
    shadowOpacity: 0.02,
    elevation: 1,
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
