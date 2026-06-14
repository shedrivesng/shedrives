import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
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

import { confirmEmailVerification, sendEmailVerification, updateMyProfile } from '@shedrives/api';
import { AppHeader } from '@shedrives/ui/components/auth/app-header';
import { OtpInput } from '@shedrives/ui/components/auth/otp-input';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';

import { useEmailVerification } from '@shedrives/ui/lib/email-verification';

const OTP_LENGTH = 6;

export default function VerifyEmailScreen() {
  // Two ways in: the personal-info edit flow (email from shared context, success
  // returns there) and the sign-up flow (email + flow arrive as params, success
  // continues forward into KYC carrying phone+name).
  const params = useLocalSearchParams<{
    flow?: string;
    email?: string;
    name?: string;
    phone?: string;
  }>();
  const ctx = useEmailVerification();
  const isSignup = params.flow === 'sign-up';
  const email = isSignup ? params.email ?? '' : ctx.email;

  const [code, setCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isComplete = code.length === OTP_LENGTH;

  const goForward = () =>
    router.replace({
      pathname: '/face-verification',
      params: { phone: params.phone, name: params.name },
    });

  // In sign-up we land here fresh, so send the first code on mount. (In the
  // personal-info flow the code was already sent before navigating in.)
  const sentRef = useRef(false);
  useEffect(() => {
    if (isSignup && email && !sentRef.current) {
      sentRef.current = true;
      sendEmailVerification(email).catch((e) =>
        setError(e instanceof Error ? e.message : 'Could not send the code.'),
      );
    }
  }, [isSignup, email]);

  const handleVerify = async () => {
    if (!isComplete || verifying) return;
    setError(null);
    setVerifying(true);
    try {
      await confirmEmailVerification(email, code);
      // Persist on the profile so the verified state survives a restart.
      await updateMyProfile({ email, email_verified: true });
      if (isSignup) {
        goForward();
      } else {
        ctx.markVerified();
        router.back();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That code was invalid. Please try again.');
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    setCode('');
    setError(null);
    try {
      await sendEmailVerification(email);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not resend the code.');
    }
  };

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

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <View style={styles.resendRow}>
            <Text style={styles.resendPrompt}>Didn&apos;t get the code?</Text>
            <Pressable onPress={handleResend} hitSlop={8}>
              <Text style={styles.resendLink}>Resend</Text>
            </Pressable>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <PrimaryButton
            label={verifying ? 'Verifying…' : 'Verify'}
            onPress={handleVerify}
            disabled={!isComplete || verifying}
          />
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
  errorText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.danger,
    textAlign: 'center',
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
    gap: Spacing.md,
  },
});
