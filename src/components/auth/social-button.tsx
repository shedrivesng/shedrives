import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GoogleIcon } from '@/components/auth/google-icon';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';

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
  return (
    <Pressable
      onPress={onPress}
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
  );
}

const styles = StyleSheet.create({
  button: {
    flex: 1,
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
    opacity: 0.7,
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
