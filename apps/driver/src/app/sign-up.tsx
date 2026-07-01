import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { isIdentityBlocked, isIdentityRegistered, startPhoneSignUp } from '@shedrives/api';
import { PhoneInput } from '@shedrives/ui/components/auth/phone-input';
import { TextField } from '@shedrives/ui/components/auth/text-field';
import { TermsAcceptance } from '@shedrives/ui/components/shared/terms-acceptance';
import { useToast } from '@shedrives/ui/components/shared/toast';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Dropdown } from '@shedrives/ui/components/shared/dropdown';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

import { driverTerms } from '@/data/terms';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CITIES = [
  'Abia',
  'Abuja (FCT)',
  'Adamawa',
  'Akwa Ibom',
  'Anambra',
  'Bauchi',
  'Bayelsa',
  'Benue',
  'Borno',
  'Cross River',
  'Delta',
  'Ebonyi',
  'Edo',
  'Ekiti',
  'Enugu',
  'Gombe',
  'Imo',
  'Jigawa',
  'Kaduna',
  'Kano',
  'Katsina',
  'Kebbi',
  'Kogi',
  'Kwara',
  'Lagos',
  'Nasarawa',
  'Niger',
  'Ogun',
  'Ondo',
  'Osun',
  'Oyo',
  'Plateau',
  'Rivers',
  'Sokoto',
  'Taraba',
  'Yobe',
  'Zamfara',
];

export default function SignUpStepOne() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [phoneDigits, setPhoneDigits] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // PhoneInput reports digits only once they form a valid number.
  const handleValidPhone = useCallback((digits: string) => setPhoneDigits(digits), []);

  const canContinue =
    EMAIL_RE.test(email.trim()) &&
    city.length > 0 &&
    phoneDigits.length === 10 &&
    accepted;

  const handleContinue = async () => {
    if (!canContinue || loading) return;
    const phone = `+234${phoneDigits}`;
    setError(null);
    setLoading(true);
    try {
      // Block re-registration for a DEACTIVATED account (a self-deleted user is
      // allowed back). The DB trigger enforces this for real; this just shows a
      // clear message first.
      if (await isIdentityBlocked(phone, email.trim())) {
        const msg =
          'This phone number or email belongs to a deactivated SheDrives account and can no longer be used to register.';
        setError(msg);
        toast.show({ message: msg, tone: 'error' });
        return;
      }
      // Already a live account? Stop here and point them to sign-in — otherwise
      // signInWithOtp would just log them into the existing account silently.
      if (await isIdentityRegistered(phone, email.trim())) {
        const msg = 'This phone number or email is already registered. Please sign in instead.';
        setError(msg);
        toast.show({ message: msg, tone: 'error' });
        return;
      }
      // Send the phone OTP and stash the driver's details as auth metadata; the
      // account (and profile row) is created once the code is verified. Email
      // verification then runs as its own step after the OTP screen.
      await startPhoneSignUp({
        phone,
        email: email.trim(),
        city: city.trim(),
        role: 'driver',
        referralCode: referralCode.trim().toUpperCase(),
      });
      router.push({
        pathname: '/verify-otp',
        params: {
          phone,
          flow: 'sign-up',
          email: email.trim(),
          city: city.trim(),
          referralCode: referralCode.trim().toUpperCase(),
        },
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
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
        <View style={styles.progressBar}>
          <View style={[styles.progressSegment, styles.progressActive]} />
          <View style={styles.progressSegment} />
          <View style={styles.progressSegment} />
          <View style={styles.progressSegment} />
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View style={styles.headingBlock}>
              <Text style={styles.title}>Become a Driver</Text>
            </View>

            <TextField
              label="Email"
              value={email}
              onChangeText={setEmail}
              placeholder="Enter email"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
            />

            <PhoneInput onValid={handleValidPhone} />

            <View style={styles.fieldWrapper}>
              <Text style={styles.fieldLabel}>State</Text>
              <Dropdown
                value={city}
                options={CITIES}
                onChange={setCity}
                placeholder="Select state"
              />
            </View>

            <TextField
              label="Referral code (optional)"
              value={referralCode}
              onChangeText={(t) => setReferralCode(t.replace(/\s/g, '').toUpperCase())}
              placeholder="Enter a driver's code"
              autoCapitalize="characters"
              autoCorrect={false}
            />

            <TermsAcceptance doc={driverTerms} accepted={accepted} onToggle={setAccepted} />

            <Text style={styles.disclaimerText}>
              Once you've become a driver, we will occasionally send you offers and promotions related to our services. You can always unsubscribe by changing your communication preferences.
            </Text>
          </ScrollView>

          <View style={styles.footer}>
            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            <PrimaryButton
              label="Register as a Driver"
              onPress={handleContinue}
              disabled={!canContinue}
              loading={loading}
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
    backgroundColor: Colors.lightGray, // Match header color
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
  progressBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    paddingTop: Spacing.lg,
  },
  progressSegment: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#e0e0e0',
  },
  progressActive: {
    backgroundColor: Colors.primary,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.xxl,
    gap: Spacing.xxl,
  },
  headingBlock: {
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 24,
    color: Colors.black,
  },
  fieldWrapper: {
    gap: Spacing.xs,
  },
  fieldLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
  },
  disclaimerText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
    lineHeight: 18,
    marginTop: -Spacing.sm, // pull it up closer to terms
  },
  footer: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xl,
    paddingTop: Spacing.md,
    gap: Spacing.sm,
  },
  errorText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.danger,
    textAlign: 'center',
  },
});
