import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@shedrives/ui/components/auth/app-header';
import { DividerWithText } from '@shedrives/ui/components/auth/divider-with-text';
import { FormFooter } from '@shedrives/ui/components/auth/form-footer';
import { InfoAlert } from '@shedrives/ui/components/auth/info-alert';
import { PhoneInput } from '@shedrives/ui/components/auth/phone-input';
import { SocialButton } from '@shedrives/ui/components/auth/social-button';
import { TermsAcceptance } from '@shedrives/ui/components/shared/terms-acceptance';
import { TextField } from '@shedrives/ui/components/auth/text-field';
import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';

import { riderTerms } from '@/data/terms';

const ROUTE_DELAY_MS = 600;

export default function SignUpScreen() {
  const routedRef = useRef(false);
  const [fullName, setFullName] = useState('');
  const [phoneDigits, setPhoneDigits] = useState('');
  const [accepted, setAccepted] = useState(false);

  const handleValidPhone = useCallback((digits: string) => setPhoneDigits(digits), []);

  // Auto-route once name is set, phone is valid, AND T&C is accepted — any order.
  useEffect(() => {
    if (routedRef.current) return;
    if (fullName.trim().length < 2) return;
    if (phoneDigits.length !== 10) return;
    if (!accepted) return;
    routedRef.current = true;
    const t = setTimeout(() => {
      router.push({
        pathname: '/verify-otp',
        params: { phone: `+234${phoneDigits}`, flow: 'sign-up', name: fullName.trim() },
      });
    }, ROUTE_DELAY_MS);
    return () => clearTimeout(t);
  }, [fullName, phoneDigits, accepted]);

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
            <Text style={styles.title}>Create your account</Text>
            <Text style={styles.subtitle}>
              Join the safest community for women on the move.
            </Text>
          </View>

          <InfoAlert text="We use your phone number to verify your identity and keep your account secure." />

          <TextField
            label="Full Name"
            value={fullName}
            onChangeText={setFullName}
            placeholder="Jane Doe"
            autoCapitalize="words"
            autoComplete="name"
          />

          <PhoneInput onValid={handleValidPhone} />

          <DividerWithText text="OR SIGN UP WITH" />

          <View style={styles.socialRow}>
            <SocialButton provider="google" onPress={() => { /* TODO */ }} />
            <SocialButton provider="apple" onPress={() => { /* TODO */ }} />
          </View>

          <TermsAcceptance doc={riderTerms} accepted={accepted} onToggle={setAccepted} />
        </ScrollView>

        <View style={styles.footer}>
          <FormFooter
            promptText="Already have an account?"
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
    color: Colors.mutedText,
  },
  socialRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  footer: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.md,
    paddingTop: Spacing.md,
  },
});
