import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

export default function WelcomeScreen() {
  const { height } = useWindowDimensions();

  return (
    <View style={styles.root}>
      <StatusBar style="light" />

      <Image
        source={require('@/assets/images/onboarding1.jpg')}
        style={[styles.hero, { height: height * 0.58 }]}
        contentFit="cover"
      />

      <SafeAreaView edges={['bottom']} style={styles.sheet}>
        <View style={styles.card}>
          <Text style={styles.title}>Join SheDrives as a Driver</Text>
          <Text style={styles.description}>
            SheDrives is Nigeria&apos;s women-only ride-hailing platform built on safety and trust.
            Drive on your own schedule, earn on your terms, and be part of a community that puts
            women first.
          </Text>
        </View>

        <View style={styles.ctaWrap}>
          <PrimaryButton
            label="Get Started"
            onPress={() => router.push('/sign-up')}
            trailingIcon={<Ionicons name="arrow-forward" size={18} color={Colors.white} />}
          />
          <Pressable
            style={styles.signInRow}
            onPress={() => router.push('/login')}
            hitSlop={8}>
            <Text style={styles.signInPrompt}>Already a driver? </Text>
            <Text style={styles.signInLink}>Sign in</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  hero: {
    width: '100%',
  },
  sheet: {
    flex: 1,
    marginTop: -Spacing.xxl,
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    justifyContent: 'space-between',
  },
  card: {
    gap: Spacing.md,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 30,
    lineHeight: 36,
    color: Colors.primary,
  },
  description: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.mutedText,
  },
  ctaWrap: {
    paddingBottom: Spacing.lg,
    gap: Spacing.lg,
  },
  signInRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 5,
  },
  signInPrompt: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.mutedText,
  },
  signInLink: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.primary,
  },
});
