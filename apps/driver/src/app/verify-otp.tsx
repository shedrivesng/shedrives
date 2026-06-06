import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState, useEffect } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { OtpInput } from '@shedrives/ui/components/auth/otp-input';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Spacing } from '../../../../packages/ui/constants/theme';

const OTP_LENGTH = 6;

export default function VerifyOtpScreen() {
  const { phone, flow, name, method } = useLocalSearchParams<{
    phone?: string;
    flow?: string;
    name?: string;
    method?: string;
  }>();
  const [code, setCode] = useState('');
  const [timer, setTimer] = useState(30);

  const isComplete = code.length === OTP_LENGTH;

  useEffect(() => {
    if (timer > 0) {
      const interval = setInterval(() => setTimer((t) => t - 1), 1000);
      return () => clearInterval(interval);
    }
  }, [timer]);

  useEffect(() => {
    if (isComplete) {
      handleVerify();
    }
  }, [code]);

  const handleVerify = () => {
    if (!isComplete) return;
    if (flow === 'sign-up') {
      router.replace({ pathname: '/face-verification', params: { phone, name } });
    } else {
      router.replace('/home');
    }
  };

  const handleResend = () => {
    if (timer === 0) {
      setCode('');
      setTimer(30);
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
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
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
            <PrimaryButton label="Verify" onPress={handleVerify} disabled={!isComplete} />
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
