import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  confirmPhoneLink,
  getMyProfile,
  signOut,
  startPhoneLink,
  startPhoneLogin,
  startPhoneSignUp,
  verifyPhoneOtp,
} from '@shedrives/api';
import { AppHeader } from '@shedrives/ui/components/auth/app-header';
import { OtpInput } from '@shedrives/ui/components/auth/otp-input';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';

const OTP_LENGTH = 6;

export default function VerifyOtpScreen() {
  const { phone, flow, email, city } = useLocalSearchParams<{
    phone?: string;
    flow?: string;
    email?: string;
    city?: string;
  }>();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isComplete = code.length === OTP_LENGTH;

  const handleVerify = async () => {
    if (!isComplete || loading || !phone) return;
    setError(null);
    setLoading(true);
    try {
      // 'link' = a Google user adding their phone: confirm the phone-change OTP
      // and attach it to their existing account, then enter the app.
      if (flow === 'link') {
        await confirmPhoneLink(phone, code);
        router.replace('/home');
        return;
      }
      // Confirms the code and sets the session. For sign-up this is also the
      // moment the account + profile row are created (via the DB trigger).
      await verifyPhoneOtp(phone, code);
      // Riders and drivers share one auth pool, so a DRIVER's number passes the
      // OTP here too — turn it away (mirrors the Google login's role guard).
      if (flow !== 'sign-up') {
        const profile = await getMyProfile();
        if (profile && profile.role !== 'rider') {
          await signOut();
          setError('This number belongs to a driver account. Please log in on the SheDrives Driver app.');
          return;
        }
      }
      if (flow === 'sign-up') {
        // Email verification is no longer part of sign-up — users verify their
        // email later from Personal Info. Continue straight into the face check.
        router.replace('/face-verification');
      } else {
        router.replace('/home');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That code was incorrect. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resending || !phone) return;
    setError(null);
    setResending(true);
    setCode('');
    try {
      // Re-send through the same path the user arrived from so sign-up metadata
      // (email/city) is preserved.
      if (flow === 'link') {
        await startPhoneLink(phone);
      } else if (flow === 'sign-up') {
        await startPhoneSignUp({ phone, email, city });
      } else {
        await startPhoneLogin(phone);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not resend the code. Please try again.');
    } finally {
      setResending(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <AppHeader showBack onBack={() => router.back()} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.headingBlock}>
            <Text style={styles.title}>Enter verification code</Text>
            <Text style={styles.subtitle}>
              We sent a 6-digit code to{' '}
              <Text style={styles.subtitleStrong}>{phone ?? 'your phone'}</Text>.
            </Text>
          </View>

          <OtpInput value={code} onChange={setCode} length={OTP_LENGTH} autoFocus />

          <View style={styles.resendRow}>
            <Text style={styles.resendPrompt}>Didn&apos;t get the code?</Text>
            <Pressable onPress={handleResend} hitSlop={8} disabled={resending}>
              <Text style={styles.resendLink}>{resending ? 'Sending…' : 'Resend'}</Text>
            </Pressable>
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}
        </ScrollView>

        <View style={styles.footer}>
          <PrimaryButton label="Verify" onPress={handleVerify} disabled={!isComplete} loading={loading} />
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
  errorText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.danger,
    textAlign: 'center',
  },
  footer: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.md,
    paddingTop: Spacing.md,
  },
});
