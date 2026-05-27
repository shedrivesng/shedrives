import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useRef } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@shedrives/ui/components/auth/app-header';
import { FormFooter } from '@shedrives/ui/components/auth/form-footer';
import { InfoAlert } from '@shedrives/ui/components/auth/info-alert';
import { PhoneInput } from '@shedrives/ui/components/auth/phone-input';
import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';

const ROUTE_DELAY_MS = 600;

export default function ResetPasswordScreen() {
  const routedRef = useRef(false);

  const handleValidPhone = useCallback((digits: string) => {
    if (routedRef.current) return;
    routedRef.current = true;
    setTimeout(() => {
      router.push({
        pathname: '/verify-otp',
        params: { phone: `+234${digits}`, flow: 'reset' },
      });
    }, ROUTE_DELAY_MS);
  }, []);

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <AppHeader showBack onBack={() => router.back()} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.headingBlock}>
            <Text style={styles.title}>Recover your account</Text>
            <Text style={styles.subtitle}>
              Enter the phone number linked to your account and we&apos;ll send a verification
              code.
            </Text>
          </View>

          <InfoAlert text="For your security, we'll only send the code to a phone number that matches a SheDrives account." />

          <PhoneInput onValid={handleValidPhone} autoFocus />
        </ScrollView>

        <View style={styles.footer}>
          <FormFooter
            promptText="Remembered it?"
            linkText="Sign in"
            onLinkPress={() => router.replace('/login')}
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
    lineHeight: 22,
    color: Colors.mutedText,
  },
  footer: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.md,
    paddingTop: Spacing.md,
  },
});
