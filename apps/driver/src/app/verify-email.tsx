import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@shedrives/ui/components/auth/app-header';
import { OtpInput } from '@shedrives/ui/components/auth/otp-input';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';

import { useEmailVerification } from '@shedrives/ui/lib/email-verification';

const OTP_LENGTH = 6;

export default function VerifyEmailScreen() {
  const { email, markVerified } = useEmailVerification();
  const [code, setCode] = useState('');
  const isComplete = code.length === OTP_LENGTH;

  const handleVerify = () => {
    if (!isComplete) return;
    markVerified();
    router.back();
  };

  const handleResend = () => setCode('');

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
            <Text style={styles.title}>Verify your email</Text>
            <Text style={styles.subtitle}>
              We sent a 6-digit code to{' '}
              <Text style={styles.subtitleStrong}>{email}</Text>.
            </Text>
          </View>

          <OtpInput value={code} onChange={setCode} length={OTP_LENGTH} autoFocus />

          <View style={styles.resendRow}>
            <Text style={styles.resendPrompt}>Didn&apos;t get the code?</Text>
            <Pressable onPress={handleResend} hitSlop={8}>
              <Text style={styles.resendLink}>Resend</Text>
            </Pressable>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <PrimaryButton label="Verify" onPress={handleVerify} disabled={!isComplete} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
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
  subtitleStrong: {
    fontFamily: Fonts.semiBold,
    color: Colors.black,
  },
  resendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
  },
  resendPrompt: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.mutedText,
  },
  resendLink: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.primary,
  },
  footer: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.md,
    paddingTop: Spacing.md,
  },
});
