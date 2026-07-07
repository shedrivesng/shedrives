import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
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
import { createURL } from 'expo-linking';

import {
  discardGoogleOnlyAccount,
  emailPendingVerification,
  finishGoogleOAuth,
  getMyProfile,
  getPhoneRole,
  signOut,
  startGoogleOAuth,
  startPhoneLogin,
} from '@shedrives/api';
import { DividerWithText } from '@shedrives/ui/components/auth/divider-with-text';
import { FormFooter } from '@shedrives/ui/components/auth/form-footer';
import { InfoAlert } from '@shedrives/ui/components/auth/info-alert';
import { PhoneInput } from '@shedrives/ui/components/auth/phone-input';
import { SocialButton } from '@shedrives/ui/components/auth/social-button';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { devSafeRedirect, runOAuthBrowserSession } from '@shedrives/ui/lib/google-oauth-browser';

// Google sign-in: verified end-to-end in Expo Go (2026-07-07). The Android
// release-build return leg (browser → shedrives:// deep link) is the one path
// not yet seen working on a device — if the APK misbehaves, set this to false
// (or __DEV__) and republish the update to hide the button again.
const GOOGLE_LOGIN_ENABLED = true;

export default function LoginScreen() {
  const [phoneDigits, setPhoneDigits] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The auth-callback screen lands back here with a message when a Google
  // sign-in it finished (Android deep-link path) didn't produce a login.
  const { googleError } = useLocalSearchParams<{ googleError?: string }>();
  useEffect(() => {
    if (typeof googleError === 'string' && googleError) setError(googleError);
  }, [googleError]);

  const handleValidPhone = useCallback((digits: string) => setPhoneDigits(digits), []);

  const canLogin = phoneDigits.length === 10;

  const handleLogin = useCallback(async () => {
    if (!canLogin || loading) return;
    const phone = `+234${phoneDigits}`;
    setError(null);
    setLoading(true);
    try {
      // A driver's number would pass the OTP (shared auth pool) — catch it
      // before spending an SMS. Fails open; verify-otp still enforces the role.
      if ((await getPhoneRole(phone)) === 'driver') {
        setError('This number belongs to a driver account. Please log in on the SheDrives Driver app.');
        return;
      }
      // Send a code to this number only if it already has an account.
      await startPhoneLogin(phone);
      router.push({
        pathname: '/verify-otp',
        params: { phone, flow: 'login' },
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [canLogin, loading, phoneDigits]);

  const handleGoogle = useCallback(async () => {
    if (googleLoading) return;
    setError(null);
    setGoogleLoading(true);
    try {
      // Open Google in a secure in-app browser; it returns to our deep link with
      // a one-time code we exchange for a session. devSafeRedirect makes the
      // Expo Go dev URL pass Supabase's redirect validation (see its docstring).
      const redirectTo = devSafeRedirect(createURL('auth-callback'));
      const url = await startGoogleOAuth(redirectTo);
      const code = await runOAuthBrowserSession(url, redirectTo);
      // Browser closed, or Android delivered the redirect to /auth-callback
      // (which finishes the exchange itself) — nothing more to do here.
      if (!code) return;
      // Google is LOGIN-ONLY. `needsPhone` means there's no SheDrives account
      // behind this Google email (it has no verified phone), so it's not a real
      // login — turn them away and sign the throwaway session out.
      const { needsPhone, email } = await finishGoogleOAuth(code);
      if (needsPhone) {
        // Check WHY before discarding the throwaway session (the RPC needs it):
        // an unverified typed-in email is the usual culprit, not a missing account.
        const pendingEmail = await emailPendingVerification(email);
        await discardGoogleOnlyAccount();
        setError(
          pendingEmail
            ? 'This email is on a SheDrives account that hasn’t been verified yet. Log in with your phone number, verify your email under Personal Info, then try Google again.'
            : 'No SheDrives account found for this Google email. Please sign up with your phone number first.'
        );
        return;
      }
      // A Google email can belong to a DRIVER account — keep it out of the
      // rider app (mirrors the driver login's role guard).
      const profile = await getMyProfile();
      if (profile?.role !== 'rider') {
        await signOut();
        setError('This account is registered as a driver. Please log in on the SheDrives Driver app.');
        return;
      }
      router.replace('/home');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Google sign-in failed. Please try again.');
    } finally {
      setGoogleLoading(false);
    }
  }, [googleLoading]);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <SafeAreaView edges={['top']} style={styles.headerArea}>
        <View style={styles.customHeader}>
          <Text style={styles.headerTitle}>Sign in</Text>
          <Pressable onPress={() => router.replace('/onboarding')} hitSlop={12} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color={Colors.black} />
          </Pressable>
        </View>
      </SafeAreaView>

      <View style={styles.sheet}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View style={styles.headingBlock}>
              <Text style={styles.title}>Welcome back</Text>
              <Text style={styles.subtitle}>Your journey, secured with care.</Text>
            </View>

            <InfoAlert text="For your safety, we verify every number to ensure a secure community of verified riders and drivers." />

            <PhoneInput onValid={handleValidPhone} autoFocus />

            {GOOGLE_LOGIN_ENABLED && (
              <>
                <DividerWithText text="OR CONTINUE WITH" />

                <View style={styles.socialRow}>
                  <SocialButton provider="google" onPress={handleGoogle} />
                </View>
              </>
            )}

            {/* Lives in the scroll content, not the fixed footer: the phone
                input auto-opens the keyboard, which hides the footer on
                Android — here the link stays reachable. */}
            <View style={styles.footerLink}>
              <FormFooter
                promptText="New here?"
                linkText="Create an account"
                onLinkPress={() => router.replace('/sign-up')}
              />
            </View>
          </ScrollView>

          <View style={styles.footer}>
            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            <PrimaryButton label="Login" onPress={handleLogin} disabled={!canLogin} loading={loading} />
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
  flex: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xxl,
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
    paddingBottom: Spacing.xl,
    paddingTop: Spacing.md,
    gap: Spacing.sm,
  },
  footerLink: {
    alignItems: 'center',
  },
  errorText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.danger,
    textAlign: 'center',
  },
});
