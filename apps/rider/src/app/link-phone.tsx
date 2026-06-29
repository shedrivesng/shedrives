import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { isIdentityBlocked, isIdentityRegistered, signOut, startPhoneLink } from '@shedrives/api';
import { AppHeader } from '@shedrives/ui/components/auth/app-header';
import { InfoAlert } from '@shedrives/ui/components/auth/info-alert';
import { PhoneInput } from '@shedrives/ui/components/auth/phone-input';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';

// Shown after Google sign-in when the account has no phone number yet. SheDrives
// is phone-first (rides, SOS, the denylist all key off the number), so a Google
// user adds and verifies one here before entering the app. We attach the number
// to their existing session via `startPhoneLink` → OTP → `confirmPhoneLink`.
export default function LinkPhoneScreen() {
  const [phoneDigits, setPhoneDigits] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleValidPhone = useCallback((digits: string) => setPhoneDigits(digits), []);
  const canContinue = phoneDigits.length === 10;

  const handleContinue = useCallback(async () => {
    if (!canContinue || loading) return;
    const phone = `+234${phoneDigits}`;
    setError(null);
    setLoading(true);
    try {
      if (await isIdentityBlocked(phone)) {
        setError('This number belongs to a deactivated SheDrives account and can’t be used.');
        return;
      }
      // A phone already on another account can't be attached here (Supabase
      // enforces uniqueness); stop early with a clear message.
      if (await isIdentityRegistered(phone)) {
        setError('This number is already linked to another account. Please use a different one.');
        return;
      }
      await startPhoneLink(phone);
      router.push({ pathname: '/verify-otp', params: { phone, flow: 'link' } });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send the code. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [canContinue, loading, phoneDigits]);

  const handleSignOut = useCallback(async () => {
    try {
      await signOut();
    } finally {
      router.replace('/onboarding');
    }
  }, []);

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <AppHeader />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.headingBlock}>
            <Text style={styles.title}>Add your phone number</Text>
            <Text style={styles.subtitle}>
              SheDrives uses your number to connect you with drivers and keep you safe. We’ll text you a
              6-digit code to confirm it.
            </Text>
          </View>

          <InfoAlert text="Your phone number is how your driver reaches you and how SOS alerts your trusted contacts." />

          <PhoneInput onValid={handleValidPhone} autoFocus />

          {error ? <Text style={styles.errorText}>{error}</Text> : null}
        </ScrollView>

        <View style={styles.footer}>
          <PrimaryButton label="Send code" onPress={handleContinue} disabled={!canContinue} loading={loading} />
          <Pressable onPress={handleSignOut} hitSlop={8} style={styles.signOutLink}>
            <Text style={styles.signOutText}>Use a different account</Text>
          </Pressable>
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
    gap: Spacing.sm,
  },
  signOutLink: {
    alignItems: 'center',
    paddingVertical: Spacing.xs,
  },
  signOutText: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.mutedText,
  },
});
