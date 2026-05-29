import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@shedrives/ui/components/auth/app-header';
import { PhoneInput } from '@shedrives/ui/components/auth/phone-input';
import { TextField } from '@shedrives/ui/components/auth/text-field';
import { TermsAcceptance } from '@shedrives/ui/components/shared/terms-acceptance';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';

import { ImageUpload } from '@/components/auth/image-upload';
import { driverTerms } from '@/data/terms';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SignUpStepOne() {
  const [photo, setPhoto] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [phoneDigits, setPhoneDigits] = useState('');
  const [accepted, setAccepted] = useState(false);

  // PhoneInput reports digits only once they form a valid number.
  const handleValidPhone = useCallback((digits: string) => setPhoneDigits(digits), []);

  const canContinue =
    fullName.trim().length >= 2 &&
    EMAIL_RE.test(email.trim()) &&
    address.trim().length >= 4 &&
    phoneDigits.length === 10 &&
    accepted;

  const routedRef = useRef(false);
  const handleContinue = () => {
    if (!canContinue || routedRef.current) return;
    routedRef.current = true;
    router.push({
      pathname: '/verify-otp',
      params: { phone: `+234${phoneDigits}`, flow: 'sign-up', name: fullName.trim() },
    });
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
            <Text style={styles.title}>Create your driver account</Text>
            <Text style={styles.subtitle}>Tell us a bit about you to get started.</Text>
          </View>

          <ImageUpload
            variant="avatar"
            label="Add profile photo"
            value={photo}
            onChange={setPhoto}
          />

          <TextField
            label="Full Name"
            value={fullName}
            onChangeText={setFullName}
            placeholder="Jane Doe"
            autoCapitalize="words"
            autoComplete="name"
          />

          <TextField
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="jane@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />

          <PhoneInput onValid={handleValidPhone} />

          <TextField
            label="Home Address"
            value={address}
            onChangeText={setAddress}
            placeholder="House number, street, city, state"
            autoCapitalize="words"
            multiline
            style={styles.addressInput}
          />

          <TermsAcceptance doc={driverTerms} accepted={accepted} onToggle={setAccepted} />
        </ScrollView>

        <View style={styles.footer}>
          <PrimaryButton label="Continue" onPress={handleContinue} disabled={!canContinue} />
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
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xl,
    gap: Spacing.xl,
  },
  headingBlock: {
    gap: Spacing.sm,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 24,
    lineHeight: 30,
    color: Colors.black,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.mutedText,
  },
  addressInput: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  footer: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.md,
    paddingTop: Spacing.md,
  },
});
