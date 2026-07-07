import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import {
  discardGoogleOnlyAccount,
  emailPendingVerification,
  finishGoogleOAuth,
  getMyProfile,
  signOut,
} from '@shedrives/api';
import { Colors } from '@shedrives/ui/constants/theme';
import { friendlyGoogleAuthError } from '@shedrives/ui/lib/google-oauth-browser';

// Landing for the Google OAuth deep link (shedrivesdriver://auth-callback?code=...).
// On iOS WebBrowser.openAuthSessionAsync captures the redirect and the login
// screen finishes the exchange, but on Android the deep link often reaches the
// router instead (the browser result comes back as "dismiss"), so this screen
// must be able to finish the sign-in itself. finishGoogleOAuth dedupes the
// exchange, so both paths firing for the same redirect is safe.
export default function AuthCallbackScreen() {
  const { code, error_description: errorDescription } = useLocalSearchParams<{
    code?: string;
    error_description?: string;
  }>();

  useEffect(() => {
    let cancelled = false;
    const failToLogin = (message: string) =>
      router.replace({ pathname: '/login', params: { googleError: message } });
    (async () => {
      try {
        if (typeof code !== 'string' || !code) {
          throw new Error(
            typeof errorDescription === 'string' && errorDescription
              ? friendlyGoogleAuthError(errorDescription.replace(/\+/g, ' '))
              : 'Google sign-in didn’t complete. Please try again.'
          );
        }
        // Google is LOGIN-ONLY (see login.tsx): `needsPhone` means no SheDrives
        // account exists behind this Google email, so it's not a real login.
        const { needsPhone, email } = await finishGoogleOAuth(code);
        if (cancelled) return;
        if (needsPhone) {
          // Check WHY before discarding the throwaway session (the RPC needs it):
          // an unverified typed-in email is the usual culprit, not a missing account.
          const pendingEmail = await emailPendingVerification(email);
          await discardGoogleOnlyAccount();
          failToLogin(
            pendingEmail
              ? 'This email is on a SheDrives account that hasn’t been verified yet. Log in with your phone number, verify your email under Personal Info, then try Google again.'
              : 'No SheDrives driver account found for this Google email. Please sign up with your phone number first.'
          );
          return;
        }
        const profile = await getMyProfile();
        if (cancelled) return;
        if (profile?.role !== 'driver') {
          await signOut();
          failToLogin('This Google account isn’t registered as a driver.');
          return;
        }
        // Route by onboarding status (mirrors the splash router).
        if (profile.verification_status === 'verified' && profile.is_active !== false) {
          router.replace('/home');
        } else if (profile.kyc_completed_at) {
          router.replace('/under-review');
        } else {
          router.replace('/face-verification');
        }
      } catch (e) {
        if (cancelled) return;
        failToLogin(e instanceof Error ? e.message : 'Google sign-in failed. Please try again.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [code, errorDescription]);

  return (
    <View style={styles.root}>
      <ActivityIndicator size="large" color={Colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
  },
});
