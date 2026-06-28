import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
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
import * as WebBrowser from 'expo-web-browser';
import { createURL, parse } from 'expo-linking';

import { finishGoogleOAuth, signOut, startGoogleOAuth, startPhoneLogin } from '@shedrives/api';
import { DividerWithText } from '@shedrives/ui/components/auth/divider-with-text';
import { FormFooter } from '@shedrives/ui/components/auth/form-footer';
import { InfoAlert } from '@shedrives/ui/components/auth/info-alert';
import { PhoneInput } from '@shedrives/ui/components/auth/phone-input';
import { SocialButton } from '@shedrives/ui/components/auth/social-button';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

// Lets the in-app browser hand the OAuth result back to the app. Harmless on
// native; required so the auth session resolves cleanly.
WebBrowser.maybeCompleteAuthSession();

export default function LoginScreen() {
  const [phoneDigits, setPhoneDigits] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleValidPhone = useCallback((digits: string) => setPhoneDigits(digits), []);

  const canLogin = phoneDigits.length === 10;

  const handleLogin = useCallback(async () => {
    if (!canLogin || loading) return;
    const phone = `+234${phoneDigits}`;
    setError(null);
    setLoading(true);
    try {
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
      // a one-time code we exchange for a session. The app is phone-first, so a
      // brand-new Google account is routed to add a phone before entering.
      const redirectTo = createURL('auth-callback');
      // TEMP (remove after setup): prints the exact redirect URL to add to the
      // Supabase Auth → URL Configuration allowlist (Expo Go uses an exp:// URL).
      console.log('[google] add this to Supabase redirect URLs →', redirectTo);
      const url = await startGoogleOAuth(redirectTo);
      const result = await WebBrowser.openAuthSessionAsync(url, redirectTo);
      if (result.type !== 'success' || !result.url) return; // dismissed / cancelled
      const code = parse(result.url).queryParams?.code;
      if (typeof code !== 'string') {
        throw new Error('Google sign-in didn’t complete. Please try again.');
      }
      // Google is LOGIN-ONLY. `needsPhone` means there's no SheDrives account
      // behind this Google email (it has no verified phone), so it's not a real
      // login — turn them away and sign the throwaway session out.
      const { needsPhone } = await finishGoogleOAuth(code);
      if (needsPhone) {
        await signOut();
        setError('No SheDrives account found for this Google email. Please sign up with your phone number first.');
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
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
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

            <DividerWithText text="OR CONTINUE WITH" />

            <View style={styles.socialRow}>
              <SocialButton provider="google" onPress={handleGoogle} />
            </View>
          </ScrollView>

          <View style={styles.footer}>
            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            <PrimaryButton label="Login" onPress={handleLogin} disabled={!canLogin} loading={loading} />
            <View style={styles.footerLink}>
              <FormFooter
                promptText="New here?"
                linkText="Create an account"
                onLinkPress={() => router.replace('/sign-up')}
              />
            </View>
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
