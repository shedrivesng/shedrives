import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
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
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { saveRiderKyc, verifyNin } from "@shedrives/api";
import { TextField } from "@shedrives/ui/components/auth/text-field";
import { AddressAutocomplete } from "@shedrives/ui/components/shared/address-autocomplete";
import { ImportContactsSheet } from "@shedrives/ui/components/shared/import-contacts-sheet";
import { useToast } from "@shedrives/ui/components/shared/toast";
import { PrimaryButton } from "@shedrives/ui/components/ui/primary-button";
import { Colors, Fonts, Radius, Spacing } from "@shedrives/ui/constants/theme";

import { Dropdown } from "@shedrives/ui/components/shared/dropdown";

import { clearOnboarding, loadKycDraft, saveKycDraft } from "@/lib/onboarding";

// Auto-format DOB as DD/MM/YY for consistent input.
function formatDob(text: string): string {
  const digits = text.replace(/\D/g, "").slice(0, 8);
  if (digits.length >= 5)
    return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
  if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2, 4)}`;
  return digits;
}

// DD/MM/YYYY (the display format) -> ISO YYYY-MM-DD for the `date` column.
// Returns null if the field wasn't fully filled.
function dobToIso(dob: string): string | null {
  const m = dob.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const [, dd, mm, yyyy] = m;
  return `${yyyy}-${mm}-${dd}`;
}

const MIN_AGE = 18;
const MAX_AGE = 80;

// Validate the DD/MM/YYYY date of birth and enforce an 18–80 age range (no
// minors, plus a sane upper bound). Returns an error message, or null if valid.
function dobAgeError(dob: string): string | null {
  const m = dob.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return "Enter your date of birth as DD/MM/YYYY.";
  const dd = Number(m[1]);
  const mm = Number(m[2]);
  const yyyy = Number(m[3]);
  const date = new Date(yyyy, mm - 1, dd);
  // JS rolls impossible dates over (e.g. 31/02 → 03/03), so compare back.
  if (
    date.getFullYear() !== yyyy ||
    date.getMonth() !== mm - 1 ||
    date.getDate() !== dd
  ) {
    return "Enter a valid date of birth.";
  }
  const today = new Date();
  let age = today.getFullYear() - yyyy;
  const hadBirthday =
    today.getMonth() > mm - 1 ||
    (today.getMonth() === mm - 1 && today.getDate() >= dd);
  if (!hadBirthday) age -= 1;
  if (age < MIN_AGE) return `You must be at least ${MIN_AGE} to use SheDrives.`;
  if (age > MAX_AGE)
    return `Please enter a valid date of birth (age ${MIN_AGE}–${MAX_AGE}).`;
  return null;
}

export default function KycScreen() {
  const toast = useToast();
  const [step, setStep] = useState<1 | 2>(1);

  // Step 1 — Personal info
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("");
  const [address, setAddress] = useState("");
  const [nin, setNin] = useState("");

  // Step 2 — Trusted contact (saved as the rider's first trusted contact)
  const [kinName, setKinName] = useState("");
  const [kinPhone, setKinPhone] = useState("");
  const [kinRelationship, setKinRelationship] = useState("");
  const [showContactImport, setShowContactImport] = useState(false);

  // Loading sheet shown after final submit
  const [submitting, setSubmitting] = useState(false);
  const [verifyingNin, setVerifyingNin] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Restore a half-finished form so an interrupted sign-up continues where it
  // stopped. `hydrated` gates the autosave below so it never overwrites the
  // saved draft with empty initial values before the load completes.
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    (async () => {
      const d = await loadKycDraft();
      if (d) {
        setStep(((d.step as 1 | 2) ?? 1));
        setFirstName(d.firstName ?? "");
        setLastName(d.lastName ?? "");
        setDob(d.dob ?? "");
        setGender(d.gender ?? "");
        setAddress(d.address ?? "");
        setNin(d.nin ?? "");
        setKinName(d.kinName ?? "");
        setKinPhone(d.kinPhone ?? "");
        setKinRelationship(d.kinRelationship ?? "");
      }
      setHydrated(true);
    })();
  }, []);

  // Autosave the form as the rider fills it in. Depending on the serialized
  // draft means the write only fires when something actually changed.
  const draftJson = JSON.stringify({
    step,
    firstName,
    lastName,
    dob,
    gender,
    address,
    nin,
    kinName,
    kinPhone,
    kinRelationship,
  });
  useEffect(() => {
    if (!hydrated) return;
    saveKycDraft(JSON.parse(draftJson));
  }, [hydrated, draftJson]);

  const handleBack = () => {
    if (step > 1) setStep((s) => (s - 1) as 1 | 2);
    else router.back();
  };

  const handleNext = async () => {
    if (step === 1) {
      // Verify the NIN with the identity provider and confirm the official name
      // matches what they entered before letting them continue.
      if (verifyingNin) return;
      setError(null);
      setVerifyingNin(true);
      try {
        const result = await verifyNin(
          nin.trim(),
          `${firstName.trim()} ${lastName.trim()}`,
        );
        if (!result.verified) {
          const msg =
            result.reason ??
            "We could not verify that NIN. Please check and try again.";
          setError(msg);
          toast.show({ message: msg, tone: "error" });
          return;
        }
        if (!result.matched) {
          const msg =
            result.reason ??
            "The name on this NIN does not match the name you entered. Please use your own NIN.";
          setError(msg);
          toast.show({ message: msg, tone: "error" });
          return;
        }
        // No "verified" toast while NIN runs on the keyless stub — it isn't truly
        // checked yet, so we don't claim it is. Re-add when a provider is live.
      } catch (e) {
        const msg =
          e instanceof Error
            ? e.message
            : "Could not verify your NIN. Please try again.";
        setError(msg);
        toast.show({ message: msg, tone: "error" });
        return;
      } finally {
        setVerifyingNin(false);
      }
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
        emergencyContactName: kinName.trim(),
        emergencyContactPhone: kinPhone.trim(),
        emergencyContactRelationship: kinRelationship.trim(),
      });
      // Onboarding is fully done — drop the local draft so a later launch goes
      // straight to home (the server's kyc_completed_at is now the source of truth).
      await clearOnboarding();
      router.replace("/home");
    } catch (e) {
      setSubmitting(false);
      setError(
        e instanceof Error
          ? e.message
          : "Could not save your details. Please try again.",
      );
    }
  };

  const dobErr = dobAgeError(dob);

  const isStep1Valid =
    firstName.trim().length > 0 &&
    lastName.trim().length > 0 &&
    dobErr === null &&
    nin.trim().length === 11;

  const isStep2Valid =
    kinName.trim().length > 0 &&
    kinPhone.trim().length >= 10 &&
    kinRelationship.trim().length > 0;

  const canContinue = step === 1 ? isStep1Valid : isStep2Valid;

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <SafeAreaView edges={["top"]} style={styles.headerArea}>
        <View style={styles.customHeader}>
          <Text style={styles.headerTitle}>Verify your identity</Text>
          <Pressable onPress={handleBack} hitSlop={12} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={Colors.black} />
          </Pressable>
          {/* No skip/close: completing KYC is required to enter the app, and the
              splash router resumes here on relaunch until kyc_completed_at is set. */}
        </View>
      </SafeAreaView>

      <View style={styles.sheet}>
        <View style={styles.progressBar}>
          <View style={[styles.progressSegment, styles.progressActive]} />
          <View
            style={[styles.progressSegment, step >= 2 && styles.progressActive]}
          />
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : "height"}>
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {step === 1 && (
              <View style={styles.stepContainer}>
                <View style={styles.headingBlock}>
                  <Text style={styles.title}>Personal information</Text>
                  <Text style={styles.subtitle}>
                    We use these details to verify your identity and keep the
                    SheDrives community safe.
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
                  required
                  value={dob}
                  onChangeText={(t) => setDob(formatDob(t))}
                  placeholder="DD/MM/YYYY"
                  keyboardType="number-pad"
                  maxLength={10}
                />
                {dob.length > 0 && dobErr ? (
                  <Text style={[styles.helperText, { color: Colors.danger }]}>
                    {dobErr}
                  </Text>
                ) : null}

                <View style={styles.fieldWrapper}>
                  <Text style={styles.fieldLabel}>Gender</Text>
                  <Dropdown
                    value={gender}
                    options={["Female", "Male"]}
                    onChange={setGender}
                    placeholder="Select gender"
                  />
                </View>

                <AddressAutocomplete
                  label="Home address"
                  value={address}
                  onChangeText={setAddress}
                  placeholder="Enter address"
                  autoCapitalize="words"
                />

                <TextField
                  label="National Identification Number (NIN)"
                  required
                  value={nin}
                  onChangeText={(t) =>
                    setNin(t.replace(/\D/g, "").slice(0, 11))
                  }
                  placeholder="Enter your NIN"
                  keyboardType="number-pad"
                  maxLength={11}
                />
                <Text style={styles.helperText}>
                  Your 11-digit NIN is found on your National ID card, Voter's
                  card, or NIMC slip. It will be kept strictly private.
                </Text>
              </View>
            )}

            {step === 2 && (
              <View style={styles.stepContainer}>
                <View style={styles.headingBlock}>
                  <Text style={styles.title}>Trusted contact</Text>
                  <Text style={styles.subtitle}>
                    Someone we can alert if you ever need help. You can add more
                    anytime from Trusted Contacts.
                  </Text>
                </View>

                <Pressable
                  onPress={() => setShowContactImport(true)}
                  style={({ pressed }) => [
                    styles.importBtn,
                    pressed && styles.importBtnPressed,
                  ]}>
                  <Ionicons
                    name="person-add-outline"
                    size={18}
                    color={Colors.primary}
                  />
                  <Text style={styles.importBtnText}>Import from contacts</Text>
                </Pressable>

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
                  onChangeText={(t) =>
                    setKinPhone(t.replace(/\D/g, "").slice(0, 11))
                  }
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
              label={
                verifyingNin
                  ? "Verifying NIN…"
                  : step === 2
                    ? "Finish & Submit"
                    : "Continue"
              }
              onPress={handleNext}
              disabled={!canContinue || submitting || verifyingNin}
              loading={verifyingNin}
            />
          </View>
        </KeyboardAvoidingView>
      </View>

      <ImportContactsSheet
        visible={showContactImport}
        onClose={() => setShowContactImport(false)}
        remaining={1}
        onImport={(selected) => {
          const c = selected[0];
          if (!c) return;
          setKinName(c.name);
          const digits = c.phone.replace(/\D/g, "");
          // Normalise an international NG number (+234…) back to local 0… form.
          const local = digits.startsWith("234")
            ? `0${digits.slice(3)}`
            : digits;
          setKinPhone(local.slice(0, 11));
        }}
      />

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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 56,
  },
  headerTitle: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.black,
  },
  backBtn: {
    position: "absolute",
    left: Spacing.xl,
  },
  sheet: {
    flex: 1,
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    overflow: "hidden",
  },
  progressBar: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    paddingTop: Spacing.lg,
  },
  progressSegment: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#e0e0e0",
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
  importBtn: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: Radius.pill,
    backgroundColor: Colors.pillBackground,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
  },
  importBtnPressed: {
    opacity: 0.85,
  },
  importBtnText: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.primary,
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
    textAlign: "center",
  },
  loadingBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  loadingCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.xxl,
    paddingHorizontal: Spacing.xxxl,
    alignItems: "center",
    gap: Spacing.md,
    minWidth: 180,
  },
  loadingText: {
    fontFamily: Fonts.semiBold,
    fontSize: 16,
    color: Colors.black,
  },
});
