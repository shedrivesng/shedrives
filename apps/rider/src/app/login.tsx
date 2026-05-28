import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useRef } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@shedrives/ui/components/auth/app-header';
import { DividerWithText } from '@shedrives/ui/components/auth/divider-with-text';
import { FormFooter } from '@shedrives/ui/components/auth/form-footer';
import { InfoAlert } from '@shedrives/ui/components/auth/info-alert';
import { PhoneInput } from '@shedrives/ui/components/auth/phone-input';
import { SocialButton } from '@shedrives/ui/components/auth/social-button';
import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';

const ROUTE_DELAY_MS = 600;

export default function LoginScreen() {
  const routedRef = useRef(false);

  const handleValidPhone = useCallback((digits: string) => {
    if (routedRef.current) return;
    routedRef.current = true;
    setTimeout(() => {
      router.push({ pathname: '/verify-otp', params: { phone: `+234${digits}`, flow: 'login' } });
    }, ROUTE_DELAY_MS);
  }, []);

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <AppHeader />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.headingBlock}>
            <Text style={styles.title}>Welcome to SheDrives</Text>
            <Text style={styles.subtitle}>Your journey, secured with care.</Text>
          </View>

          <InfoAlert text="For your safety, we verify every number to ensure a secure community of verified riders and drivers." />

          <PhoneInput onValid={handleValidPhone} autoFocus />

          <DividerWithText text="OR CONTINUE WITH" />

          <View style={styles.socialRow}>
            <SocialButton provider="google" onPress={() => { /* TODO: Google auth */ }} />
            <SocialButton provider="apple" onPress={() => { /* TODO: Apple auth */ }} />
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <FormFooter
            promptText="New here?"
            linkText="Create an account"
            onLinkPress={() => router.push('/sign-up')}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.authBackground,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xl,
    gap: Spacing.xl,
  },
  headingBlock: {
    gap: Spacing.xs,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 24,
    color: Colors.black,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.mutedText,
  },
  socialRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  footer: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.md,
    paddingTop: Spacing.md,
  },
});
