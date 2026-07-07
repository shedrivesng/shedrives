import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState, useEffect } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { getMyProfile, signOut, startPhoneLogin, startPhoneSignUp, verifyPhoneOtp } from '@shedrives/api';
import { OtpInput } from '@shedrives/ui/components/auth/otp-input';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Spacing } from '../../../../packages/ui/constants/theme';

const OTP_LENGTH = 6;

export default function VerifyOtpScreen() {
  const { phone, flow, name, email, city, referralCode } = useLocalSearchParams<{
    phone?: string;
    flow?: string;
    name?: string;
    email?: string;
    city?: string;
    method?: string;
    referralCode?: string;
  }>();
  const [code, setCode] = useState('');
  const [timer, setTimer] = useState(30);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isComplete = code.length === OTP_LENGTH;

  useEffect(() => {
    if (timer > 0) {
      const interval = setInterval(() => setTimer((t) => t - 1), 1000);
      return () => clearInterval(interval);
    }
  }, [timer]);

  const handleVerify = async () => {
    if (!isComplete || verifying || !phone) return;
    setError(null);
    setVerifying(true);
    try {
      await verifyPhoneOtp(phone, code);
      // Riders and drivers share one auth pool, so a RIDER's number passes the
      // OTP here too — turn it away (mirrors the Google login's role guard).
      if (flow !== 'sign-up') {
        const profile = await getMyProfile();
        if (profile && profile.role !== 'driver') {
          await signOut();
          setCode('');
          setError('This number belongs to a rider account. Please log in on the SheDrives rider app.');
          return;
        }
      }
      if (flow === 'sign-up') {
        // Email verification is no longer part of sign-up — drivers verify their
        // email later from Personal Info. Continue straight into the face check,
        // carrying phone+name through to KYC.
        router.replace({
          pathname: '/face-verification',
          params: { phone, name: name ?? '' },
        });
      } else {
        router.replace('/home');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That code was invalid. Please try again.');
      setCode('');
    } finally {
      setVerifying(false);
    }
  };

  // Auto-submit once all six digits are entered.
  useEffect(() => {
    if (isComplete) handleVerify();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  const handleResend = async () => {
    if (timer !== 0 || !phone) return;
    setError(null);
    setCode('');
    setTimer(30);
    try {
      if (flow === 'login') await startPhoneLogin(phone);
      else await startPhoneSignUp({ phone, email, city, role: 'driver', referralCode });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not resend the code.');
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <SafeAreaView edges={['top']} style={styles.headerArea}>
        <View style={styles.customHeader}>
          <Text style={styles.headerTitle}>Register</Text>
          <Pressable onPress={() => router.back()} hitSlop={12} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color={Colors.black} />
          </Pressable>
        </View>
      </SafeAreaView>

      <View style={styles.sheet}>
        <View style={styles.sheetHeader}>
          <Text style={styles.wordmark}>
            <Text style={styles.wordmarkPink}>SHE</Text>
            <Text style={styles.wordmarkBlack}>DRIVES</Text>
            <Text style={styles.wordmarkDriver}> Driver</Text>
          </Text>
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View style={styles.headingBlock}>
              <Text style={styles.title}>Enter code</Text>
              <Text style={styles.subtitle}>
                A 6-digit verification code was sent to{'\n'}
                <Text style={styles.subtitleStrong}>{phone ?? 'your phone'}</Text>
              </Text>
            </View>

            <View style={styles.inputWrap}>
              <OtpInput length={OTP_LENGTH} value={code} onChange={setCode} autoFocus />
            </View>

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <View style={styles.resendRow}>
              {timer > 0 ? (
                <Text style={styles.resendPrompt}>Resend code in {timer}</Text>
              ) : (
                <Pressable onPress={handleResend} hitSlop={8}>
                  <Text style={styles.resendLink}>Resend code</Text>
                </Pressable>
              )}
            </View>
          </ScrollView>

          {/* Remove Verify button since we auto verify, or keep it just in case */}
          <View style={styles.footer}>
            <PrimaryButton
              label={verifying ? 'Verifying…' : 'Verify'}
              onPress={handleVerify}
              disabled={!isComplete || verifying}
            />
          </View>
        </KeyboardAvoidingView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.lightGray,
  },
  headerArea: {
    backgroundColor: Colors.lightGray,
  },
  customHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 56,
  },
  headerTitle: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.black,
  },
  closeBtn: {
    position: 'absolute',
    right: Spacing.xl,
  },
  sheet: {
    flex: 1,
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    overflow: 'hidden',
  },
  sheetHeader: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  wordmark: {
    fontFamily: Fonts.extraBold,
    fontSize: 22,
  },
  wordmarkPink: {
    color: Colors.primary,
  },
  wordmarkBlack: {
    color: Colors.black,
  },
  wordmarkDriver: {
    color: Colors.mutedText,
    fontFamily: Fonts.medium,
    fontSize: 22,
    marginLeft: 5,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xxl,
    paddingBottom: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.lg,
  },
  headingBlock: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 24,
    color: Colors.black,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.mutedText,
    textAlign: 'center',
  },
  subtitleStrong: {
    fontFamily: Fonts.bold,
    color: Colors.primary,
  },
  errorText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.danger,
    textAlign: 'center',
  },
  inputWrap: {
    width: '100%',
    marginVertical: Spacing.md,
  },
  resendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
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
    paddingBottom: Spacing.xl,
    paddingTop: Spacing.md,
  },
});
