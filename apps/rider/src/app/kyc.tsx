import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { saveRiderKyc } from '@shedrives/api';
import { TextField } from '@shedrives/ui/components/auth/text-field';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

import { Dropdown } from '@/components/shared/dropdown';

// Auto-format DOB as DD/MM/YY for consistent input.
function formatDob(text: string): string {
  const digits = text.replace(/\D/g, '').slice(0, 8);
   if (digits.length >= 5)
    return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
  if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2, 4)}`;
  return digits;
}

// DD/MM/YYYY (the display format) -> ISO YYYY-MM-DD for the `date` column.
// Returns null if the field wasn't fully filled (DOB is optional).
function dobToIso(dob: string): string | null {
  const m = dob.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const [, dd, mm, yyyy] = m;
  return `${yyyy}-${mm}-${dd}`;
}

export default function KycScreen() {
  const [step, setStep] = useState<1 | 2>(1);

  // Step 1 — Personal info
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('');
  const [address, setAddress] = useState('');
  const [nin, setNin] = useState('');

  // Step 2 — Next of kin
  const [kinName, setKinName] = useState('');
  const [kinPhone, setKinPhone] = useState('');
  const [kinRelationship, setKinRelationship] = useState('');

  // Loading sheet shown after final submit
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleBack = () => {
    if (step > 1) setStep((s) => (s - 1) as 1 | 2);
    else router.back();
  };

  const handleNext = async () => {
    if (step === 1) {
      setStep(2);
      return;
    }
    // Step 2 → persist the KYC details onto the rider's profile row.
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      await saveRiderKyc({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        dateOfBirth: dobToIso(dob),
        gender,
        homeAddress: address.trim(),
        nin: nin.trim(),
        nextOfKinName: kinName.trim(),
        nextOfKinPhone: kinPhone.trim(),
        nextOfKinRelationship: kinRelationship.trim(),
      });
      router.replace('/home');
    } catch (e) {
      setSubmitting(false);
      setError(e instanceof Error ? e.message : 'Could not save your details. Please try again.');
    }
  };

  const isStep1Valid =
    firstName.trim().length > 0 &&
    lastName.trim().length > 0 &&
    nin.trim().length === 11;

  const isStep2Valid =
    kinName.trim().length > 0 &&
    kinPhone.trim().length >= 10 &&
    kinRelationship.trim().length > 0;

  const canContinue = step === 1 ? isStep1Valid : isStep2Valid;

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <SafeAreaView edges={['top']} style={styles.headerArea}>
        <View style={styles.customHeader}>
          <Text style={styles.headerTitle}>Verify your identity</Text>
          <Pressable onPress={handleBack} hitSlop={12} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={Colors.black} />
          </Pressable>
          <Pressable onPress={() => router.replace('/home')} hitSlop={12} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color={Colors.black} />
          </Pressable>
        </View>
      </SafeAreaView>

      <View style={styles.sheet}>
        <View style={styles.progressBar}>
          <View style={[styles.progressSegment, styles.progressActive]} />
          <View style={[styles.progressSegment, step >= 2 && styles.progressActive]} />
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>

            {step === 1 && (
              <View style={styles.stepContainer}>
                <View style={styles.headingBlock}>
                  <Text style={styles.title}>Personal information</Text>
                  <Text style={styles.subtitle}>
                    We use these details to verify your identity and keep the SheDrives community
                    safe.
                  </Text>
                </View>

                <TextField
                  label="First name"
                  required
                  value={firstName}
                  onChangeText={setFirstName}
                  placeholder="Jane"
                  autoCapitalize="words"
                />

                <TextField
                  label="Last name"
                  required
                  value={lastName}
                  onChangeText={setLastName}
                  placeholder="Doe"
                  autoCapitalize="words"
                />

                <TextField
                  label="Date of Birth"
                  value={dob}
                  onChangeText={(t) => setDob(formatDob(t))}
                  placeholder="DD/MM/YYYY"
                  keyboardType="number-pad"
                  maxLength={10}
                />

                <View style={styles.fieldWrapper}>
                  <Text style={styles.fieldLabel}>Gender</Text>
                  <Dropdown
                    value={gender}
                    options={['Female', 'Male']}
                    onChange={setGender}
                    placeholder="Select gender"
                  />
                </View>

                <TextField
                  label="Home address"
                  value={address}
                  onChangeText={setAddress}
                  placeholder="e.g. 12 Adeola Street, Ikeja, Lagos"
                  multiline
                  style={styles.multiline}
                />

                <TextField
                  label="National Identification Number (NIN)"
                  required
                  value={nin}
                  onChangeText={(t) => setNin(t.replace(/\D/g, '').slice(0, 11))}
                  placeholder="12345678901"
                  keyboardType="number-pad"
                  maxLength={11}
                />
                <Text style={styles.helperText}>
                  Your 11-digit NIN is found on your National ID card, Voter's card, or NIMC slip.
                  It will be kept strictly private.
                </Text>
              </View>
            )}

            {step === 2 && (
              <View style={styles.stepContainer}>
                <View style={styles.headingBlock}>
                  <Text style={styles.title}>Next of kin</Text>
                  <Text style={styles.subtitle}>
                    In the unlikely event of an emergency, we may need to reach someone on your
                    behalf.
                  </Text>
                </View>

                <TextField
                  label="Full name"
                  required
                  value={kinName}
                  onChangeText={setKinName}
                  placeholder="e.g. Amaka Okafor"
                  autoCapitalize="words"
                />

                <TextField
                  label="Phone number"
                  required
                  value={kinPhone}
                  onChangeText={(t) => setKinPhone(t.replace(/\D/g, '').slice(0, 11))}
                  placeholder="e.g. 08012345678"
                  keyboardType="phone-pad"
                  maxLength={11}
                />

                <TextField
                  label="Relationship"
                  required
                  value={kinRelationship}
                  onChangeText={setKinRelationship}
                  placeholder="e.g. Sister, Mother, Friend"
                  autoCapitalize="words"
                />
              </View>
            )}
          </ScrollView>

          <View style={styles.footer}>
            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            <PrimaryButton
              label={step === 2 ? 'Finish & Submit' : 'Continue'}
              onPress={handleNext}
              disabled={!canContinue || submitting}
            />
          </View>
        </KeyboardAvoidingView>
      </View>

      {/* Loading overlay after Finish & Submit */}
      <Modal visible={submitting} transparent animationType="fade">
        <View style={styles.loadingBackdrop}>
          <View style={styles.loadingCard}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>Setting up your account…</Text>
          </View>
        </View>
      </Modal>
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
  backBtn: {
    position: 'absolute',
    left: Spacing.xl,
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
  },
  stepContainer: {
    gap: Spacing.xl,
  },
  headingBlock: {
    gap: Spacing.md,
    marginBottom: Spacing.lg,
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
  fieldWrapper: {
    gap: Spacing.xs,
  },
  fieldLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
  },
  multiline: {
    minHeight: 72,
    textAlignVertical: 'top',
    paddingTop: 12,
  },
  helperText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
    lineHeight: 18,
    marginTop: -Spacing.sm,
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
  loadingBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.xxl,
    paddingHorizontal: Spacing.xxxl,
    alignItems: 'center',
    gap: Spacing.md,
    minWidth: 180,
  },
  loadingText: {
    fontFamily: Fonts.semiBold,
    fontSize: 16,
    color: Colors.black,
  },
});
