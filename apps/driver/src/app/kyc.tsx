import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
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

import { saveDriverKyc, verifyNin } from "@shedrives/api";
import { TextField } from "@shedrives/ui/components/auth/text-field";
import { AddressAutocomplete } from "@shedrives/ui/components/shared/address-autocomplete";
import { useToast } from "@shedrives/ui/components/shared/toast";
import { PrimaryButton } from "@shedrives/ui/components/ui/primary-button";
import { Colors, Fonts, Radius, Spacing } from "@shedrives/ui/constants/theme";

import { FileUpload } from "@/components/auth/file-upload";
import { MultiFileUpload } from "@/components/auth/multi-file-upload";
import { Dropdown } from "@shedrives/ui/components/shared/dropdown";
import { readUpload, readUploads } from "@/lib/files";
import {
  clearOnboardingDraft,
  loadKycDraft,
  saveKycDraft,
} from "@/lib/onboarding-draft";
import { vehicleColors, vehicleData, vehicleYears } from "../data/onboarding";

type ViewSheetData = {
  uri: string;
  label: string;
  onChange: (uri: string | null) => void;
  // Criteria shown in the viewer — flexible per upload so a photo doesn't read
  // like a document.
  criteriaTitle: string;
  criteria: string[];
} | null;

// Photo-specific checklist for the driver's portrait (not a document).
const PROFILE_PHOTO_CRITERIA = [
  "Your full face is clearly visible, front view",
  "Eyes open — no cap, glasses, or earphones",
  "Evenly lit, with no blur or glare",
  "A recent photo of you, not a document",
];

// Auto-format DOB as DD/MM/YY (2-digit year) for consistent input.
function formatDob(text: string): string {
  const digits = text.replace(/\D/g, "").slice(0, 8);
  if (digits.length >= 5)
    return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
  if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2, 4)}`;
  return digits;
}

// Convert the DD/MM/YYYY input into the ISO date the DB stores, or null if the
// field is blank/incomplete (DOB is optional in this form).
function dobToISO(dob: string): string | null {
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
  if (age < MIN_AGE)
    return `You must be at least ${MIN_AGE} to drive with SheDrives.`;
  if (age > MAX_AGE)
    return `Please enter a valid date of birth (age ${MIN_AGE}–${MAX_AGE}).`;
  return null;
}

export default function KycScreen() {
  const toast = useToast();
  const [step, setStep] = useState<2 | 3 | 4>(2);

  // Personal Info (step 2)
  const [joinAs, setJoinAs] = useState("Car owner");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("");
  const [address, setAddress] = useState("");
  const [nin, setNin] = useState("");
  const [verifyingNin, setVerifyingNin] = useState(false);
  const [step2Error, setStep2Error] = useState<string | null>(null);

  // Driver Info (step 3)
  const [licenseNumber, setLicenseNumber] = useState("");
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
  const [licenseFront, setLicenseFront] = useState<string | null>(null);
  const [licenseBack, setLicenseBack] = useState<string | null>(null);

  // Vehicle Info (step 4) — these fields accept up to 4 files each.
  const [manufacturer, setManufacturer] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [color, setColor] = useState("");
  const [plate, setPlate] = useState("");
  const [interiorPhotos, setInteriorPhotos] = useState<string[]>([]);
  const [exteriorPhotos, setExteriorPhotos] = useState<string[]>([]);
  const [vehicleLicenseDocs, setVehicleLicenseDocs] = useState<string[]>([]);
  const [inspectionReports, setInspectionReports] = useState<string[]>([]);

  // for manufacturers and model
  const manufacturers = Object.keys(vehicleData);
  const availableModels =
    manufacturer && vehicleData[manufacturer as keyof typeof vehicleData]
      ? vehicleData[manufacturer as keyof typeof vehicleData]
      : [];

  // Document view sheet
  const [viewSheet, setViewSheet] = useState<ViewSheetData>(null);

  // Loading sheet shown after final submit, before route to home
  const [submitting, setSubmitting] = useState(false);

  // Restore a half-finished sign-up: load the saved draft once on mount and
  // rehydrate every field + the step the driver was on. `hydrated` gates the
  // autosave below so it never overwrites the saved draft with empty initial
  // values before the load completes.
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    (async () => {
      const d = await loadKycDraft();
      if (d) {
        setStep(((d.step as 2 | 3 | 4) ?? 2));
        setJoinAs(d.joinAs ?? "Car owner");
        setFirstName(d.firstName ?? "");
        setLastName(d.lastName ?? "");
        setDob(d.dob ?? "");
        setGender(d.gender ?? "");
        setAddress(d.address ?? "");
        setNin(d.nin ?? "");
        setLicenseNumber(d.licenseNumber ?? "");
        setProfilePhoto(d.profilePhoto ?? null);
        setLicenseFront(d.licenseFront ?? null);
        setLicenseBack(d.licenseBack ?? null);
        setManufacturer(d.manufacturer ?? "");
        setModel(d.model ?? "");
        setYear(d.year ?? "");
        setColor(d.color ?? "");
        setPlate(d.plate ?? "");
        setInteriorPhotos(d.interiorPhotos ?? []);
        setExteriorPhotos(d.exteriorPhotos ?? []);
        setVehicleLicenseDocs(d.vehicleLicenseDocs ?? []);
        setInspectionReports(d.inspectionReports ?? []);
      }
      setHydrated(true);
    })();
  }, []);

  // Autosave the form as the driver fills it in. We depend on the serialized
  // draft so the write only fires when something actually changed.
  const draftJson = JSON.stringify({
    step,
    joinAs,
    firstName,
    lastName,
    dob,
    gender,
    address,
    nin,
    licenseNumber,
    profilePhoto,
    licenseFront,
    licenseBack,
    manufacturer,
    model,
    year,
    color,
    plate,
    interiorPhotos,
    exteriorPhotos,
    vehicleLicenseDocs,
    inspectionReports,
  });
  useEffect(() => {
    if (!hydrated) return;
    saveKycDraft(JSON.parse(draftJson));
  }, [hydrated, draftJson]);

  const handleBack = () => {
    if (step > 2) setStep((s) => (s - 1) as 2 | 3 | 4);
    else router.back();
  };

  const handleNext = async () => {
    if (step === 2) {
      // Verify the NIN with the identity provider and confirm the official name
      // matches what they entered before letting them continue.
      if (verifyingNin) return;
      setStep2Error(null);
      setVerifyingNin(true);
      try {
        const result = await verifyNin(
          nin.trim(),
          `${firstName.trim()} ${lastName.trim()}`,
        );
        if (!result.verified) {
          const msg =
            result.reason ??
            "We could not verify that NIN. Please check and try again later.";
          setStep2Error(msg);
          toast.show({ message: msg, tone: "error" });
          return;
        }
        if (!result.matched) {
          const msg =
            result.reason ??
            "The name on this NIN does not match the name you entered. Please use your own NIN.";
          setStep2Error(msg);
          toast.show({ message: msg, tone: "error" });
          return;
        }
        // No "verified" toast while NIN runs on the keyless stub — it isn't truly
        // checked yet, so we don't claim it is. Re-add when a provider is live.
      } catch (e) {
        const msg =
          e instanceof Error
            ? e.message
            : "Could not verify your NIN. Please try again later.";
        setStep2Error(msg);
        toast.show({ message: msg, tone: "error" });
        return;
      } finally {
        setVerifyingNin(false);
      }
      setStep(3);
    } else if (step === 3) setStep(4);
    else handleSubmit();
  };

  // Finish — read every picked file into base64, persist the KYC + vehicle, then
  // route to the verification wall (the account stays locked until an inspector
  // approves it). Required files are guaranteed present by isStep3/4Valid.
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const [photo, front, back, interior, exterior, vehicleLicense] =
        await Promise.all([
          readUpload(profilePhoto!),
          readUpload(licenseFront!),
          readUpload(licenseBack!),
          readUploads(interiorPhotos),
          readUploads(exteriorPhotos),
          readUploads(vehicleLicenseDocs),
        ]);

      await saveDriverKyc({
        joinAs,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        dateOfBirth: dobToISO(dob),
        gender: gender || null,
        homeAddress: address.trim(),
        nin: nin.trim(),
        licenseNumber: licenseNumber.trim(),
        profilePhoto: photo,
        licenseFront: front,
        licenseBack: back,
        vehicle: {
          manufacturer,
          model,
          year: Number(year),
          color,
          plate: plate.trim(),
          interior,
          exterior,
          vehicleLicense,
        },
      });

      // Submitted for real — wipe the local draft so the next launch routes to
      // the review wall, not back into the form.
      await clearOnboardingDraft();
      router.replace("/under-review");
    } catch (e) {
      setSubmitting(false);
      Alert.alert(
        "Could not submit",
        e instanceof Error
          ? e.message
          : "Something went wrong. Please try again.",
      );
    }
  };

  const dobErr = dobAgeError(dob);
  const isStep2Valid =
    firstName.trim().length > 0 &&
    lastName.trim().length > 0 &&
    dobErr === null &&
    address.trim().length >= 3 &&
    nin.trim().length === 11;
  const isStep3Valid =
    licenseNumber.trim().length > 0 &&
    !!profilePhoto &&
    !!licenseFront &&
    !!licenseBack;
  const isStep4Valid =
    manufacturer.trim().length > 0 &&
    model.trim().length > 0 &&
    year.length === 4 &&
    color.trim().length > 0 &&
    plate.trim().length >= 3 &&
    interiorPhotos.length > 0 &&
    exteriorPhotos.length > 0 &&
    vehicleLicenseDocs.length > 0;

  const canContinue =
    step === 2 ? isStep2Valid : step === 3 ? isStep3Valid : isStep4Valid;

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <SafeAreaView edges={["top"]} style={styles.headerArea}>
        <View style={styles.customHeader}>
          <Text style={styles.headerTitle}>Register</Text>
          <Pressable onPress={handleBack} hitSlop={12} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={Colors.black} />
          </Pressable>
          <Pressable
            onPress={() => router.replace("/welcome")}
            hitSlop={12}
            style={styles.closeBtn}>
            <Ionicons name="close" size={24} color={Colors.black} />
          </Pressable>
        </View>
      </SafeAreaView>

      <View style={styles.sheet}>
        <View style={styles.progressBar}>
          <View style={[styles.progressSegment, styles.progressActive]} />
          <View
            style={[styles.progressSegment, step >= 2 && styles.progressActive]}
          />
          <View
            style={[styles.progressSegment, step >= 3 && styles.progressActive]}
          />
          <View
            style={[styles.progressSegment, step >= 4 && styles.progressActive]}
          />
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {step === 2 && (
              <View style={styles.stepContainer}>
                <View style={styles.headingBlock}>
                  <Text style={styles.title}>Personal information</Text>
                  <Text style={styles.subtitle}>
                    Only your first name and vehicle details are visible to
                    clients during the booking
                  </Text>
                </View>

                <View style={styles.fieldWrapper}>
                  <Text style={styles.fieldLabel}>
                    I want to join SheDrives as:{" "}
                    <Text style={styles.asterisk}>*</Text>
                  </Text>
                  <Dropdown
                    value={joinAs}
                    options={["Car owner", "Dispatch rider"]}
                    onChange={setJoinAs}
                  />
                </View>

                {/* <View style={styles.linkWrapper}>
                  <Text style={styles.fieldLabel}>Have multiple vehicles?</Text>
                  <Pressable>
                    <Text style={styles.linkText}>
                      Sign up as a fleet owner →
                    </Text>
                  </Pressable>
                </View> */}

                <TextField
                  label="First name"
                  required
                  value={firstName}
                  onChangeText={setFirstName}
                  placeholder="First name"
                />

                <TextField
                  label="Last name"
                  required
                  value={lastName}
                  onChangeText={setLastName}
                  placeholder="Last name"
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
                    options={["Female"]}
                    onChange={setGender}
                    placeholder="Select gender"
                  />
                </View>

                <AddressAutocomplete
                  label="Home Address"
                  required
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
                  placeholder="12345678901"
                  keyboardType="number-pad"
                  maxLength={11}
                />
                <Text style={styles.helperText}>
                  Your 11-digit NIN is found on your National ID card,
                  Voter&apos;s card, or NIMC slip. We verify it matches your
                  name.
                </Text>

                {step2Error ? (
                  <Text style={[styles.helperText, { color: Colors.danger }]}>
                    {step2Error}
                  </Text>
                ) : null}
              </View>
            )}

            {step === 3 && (
              <View style={styles.stepContainer}>
                <View style={styles.headingBlock}>
                  <Text style={styles.title}>Driver information</Text>
                  <Text style={styles.subtitle}>
                    Your national ID and license details will be kept private.
                  </Text>
                </View>

                <View style={styles.uploadSection}>
                  <Text style={styles.uploadTitle}>
                    Driver&apos;s license number for Cars / NIN for Motorbike
                    and Tricycles. <Text style={styles.asterisk}>*</Text>
                  </Text>
                  <TextField
                    value={licenseNumber}
                    onChangeText={setLicenseNumber}
                    placeholder="AB235235"
                    autoCapitalize="characters"
                  />
                  <Text style={styles.helperText}>
                    If you&apos;re a Car driver, add your license number on your
                    driver&apos;s license. If you&apos;re a Motorbike or
                    Tricycle driver, add your National ID number.
                  </Text>
                </View>

                <View style={styles.uploadSection}>
                  <Text style={styles.uploadTitle}>
                    Driver&apos;s profile photo{" "}
                    <Text style={styles.asterisk}>*</Text>
                  </Text>
                  <Text style={styles.helperText}>
                    Please provide a clear portrait picture (not a full body
                    picture) of yourself. It should show your full face, front
                    view, with eyes open (do not wear a cap, earphones, or
                    glasses).
                  </Text>
                  {/* <ImageUpload
                    variant="document"
                    value={profilePhoto}
                    onChange={setProfilePhoto}
                    showRemove={false}
                  /> */}
                  <FileUpload
                    variant="compact"
                    value={profilePhoto}
                    onChange={setProfilePhoto}
                  />
                  {profilePhoto ? (
                    <View style={styles.docActions}>
                      <Pressable
                        style={styles.viewBtn}
                        onPress={() =>
                          setViewSheet({
                            uri: profilePhoto,
                            label: "Driver's profile photo",
                            onChange: setProfilePhoto,
                            criteriaTitle: "For a clear profile photo:",
                            criteria: PROFILE_PHOTO_CRITERIA,
                          })
                        }
                        hitSlop={6}>
                        {/* <Ionicons name="eye-outline" size={18} color={Colors.primary} /> */}
                        <Text style={styles.viewBtnText}>View photo</Text>
                      </Pressable>
                      <Pressable
                        style={styles.removeBtn}
                        onPress={() => setProfilePhoto(null)}
                        hitSlop={6}>
                        {/* <Ionicons name="trash-outline" size={16} color={Colors.danger} /> */}
                        <Text style={styles.removeBtnText}>Remove</Text>
                      </Pressable>
                    </View>
                  ) : null}
                </View>

                <View style={styles.uploadSection}>
                  <Text style={styles.uploadTitle}>
                    Driver&apos;s License <Text style={styles.asterisk}>*</Text>
                  </Text>
                  <Text style={styles.helperText}>
                    Add the front and back of a clear driver&apos;s license (not
                    expired) showing the license number, your name, date of
                    birth, and expiry date. You can provide a JTB form in place
                    of your driver&apos;s licence if it is expired.
                  </Text>
                  <View style={styles.row}>
                    <View style={styles.flexHalf}>
                      <FileUpload
                        label="Front"
                        value={licenseFront}
                        onChange={setLicenseFront}
                        hint="Tap to upload front"
                      />
                    </View>
                    <View style={styles.flexHalf}>
                      <FileUpload
                        label="Back"
                        value={licenseBack}
                        onChange={setLicenseBack}
                        hint="Tap to upload back"
                      />
                    </View>
                  </View>
                </View>
              </View>
            )}

            {step === 4 && (
              <View style={styles.stepContainer}>
                <View style={styles.headingBlock}>
                  <Text style={styles.title}>Vehicle information</Text>
                  <Text style={styles.subtitle}>
                    Please provide details of the vehicle you&apos;ll be driving
                    with SheDrives.
                  </Text>
                </View>

                <View style={styles.fieldWrapper}>
                  <Text style={styles.fieldLabel}>
                    Manufacturer <Text style={styles.asterisk}>*</Text>
                  </Text>

                  <Dropdown
                    value={manufacturer}
                    options={manufacturers}
                    onChange={(value) => {
                      setManufacturer(value);
                      setModel("");
                    }}
                    // placeholder="Select manufacturer"
                  />
                </View>

                {manufacturer ? (
                  <View style={styles.fieldWrapper}>
                    <Text style={styles.fieldLabel}>
                      Model <Text style={styles.asterisk}>*</Text>
                    </Text>

                    <Dropdown
                      value={model}
                      options={availableModels}
                      onChange={setModel}
                      // placeholder="Select model"
                    />
                    <Text style={styles.helperText}>
                      If you don't know your vehicle model from the list then
                      let us know at support@shedrivesng.com
                    </Text>
                  </View>
                ) : null}

                <View style={styles.row}>
                  <View style={styles.flexHalf}>
                    <Text style={styles.fieldLabel}>
                      Year <Text style={styles.asterisk}>*</Text>
                    </Text>
                    <Dropdown
                      value={year}
                      options={vehicleYears}
                      onChange={(t) =>
                        setYear(t.replace(/\D/g, "").slice(0, 4))
                      }
                      // placeholder="2020"
                    />
                  </View>
                  <View style={styles.flexHalf}>
                    <Text style={styles.fieldLabel}>
                      Color <Text style={styles.asterisk}>*</Text>
                    </Text>
                    <Dropdown
                      value={color}
                      onChange={setColor}
                      // placeholder="Silver"
                      options={vehicleColors}
                    />
                  </View>
                </View>

                <TextField
                  label="Plate Number"
                  required
                  value={plate}
                  onChangeText={(t) => setPlate(t.toUpperCase())}
                  // placeholder="ABC-123-XY"
                  autoCapitalize="characters"
                />

                <View style={styles.docSection}>
                  <Text style={styles.docTitle}>
                    Interior Photo of your Vehicle{" "}
                    <Text style={styles.asterisk}>*</Text>
                  </Text>
                  <Text style={styles.helperText}>
                    Provide a clear interior photo of your vehicle. Visit{" "}
                    <Text style={styles.inlineLink}>Sample Interior Photo</Text>
                  </Text>
                  <MultiFileUpload
                    value={interiorPhotos}
                    onChange={setInteriorPhotos}
                  />
                </View>

                <View style={styles.docDivider} />

                <View style={styles.docSection}>
                  <Text style={styles.docTitle}>
                    Exterior Photo of your Vehicle{" "}
                    <Text style={styles.asterisk}>*</Text>
                  </Text>
                  <Text style={styles.helperText}>
                    Provide clear exterior photos of your vehicle. Visit{" "}
                    <Text style={styles.inlineLink}>Sample Exterior Photo</Text>
                  </Text>
                  <MultiFileUpload
                    value={exteriorPhotos}
                    onChange={setExteriorPhotos}
                  />
                </View>

                <View style={styles.docDivider} />

                <View style={styles.docSection}>
                  <Text style={styles.docTitle}>
                    Vehicle License Certificate{" "}
                    <Text style={styles.asterisk}>*</Text>
                  </Text>
                  <Text style={styles.helperText}>
                    Upload the Vehicle License document of the car.
                  </Text>
                  <MultiFileUpload
                    value={vehicleLicenseDocs}
                    onChange={setVehicleLicenseDocs}
                  />
                </View>

                <View style={styles.docDivider} />

                {/* <View style={styles.docSection}>
                  <Text style={styles.docTitle}>Vehicle Inspection Report</Text>
                  <Text style={styles.helperText}>
                    Upload a clear inspection report. Make sure
                    all details are readable. Visit{" "}
                    <Text style={styles.inlineLink}>Inspection Portal</Text>
                  </Text>
                  <MultiFileUpload
                    value={inspectionReports}
                    onChange={setInspectionReports}
                  />
                </View> */}
              </View>
            )}
          </ScrollView>

          <View style={styles.footer}>
            <PrimaryButton
              label={
                verifyingNin
                  ? "Verifying NIN…"
                  : step === 4
                    ? "Finish & Submit"
                    : "Continue"
              }
              onPress={handleNext}
              disabled={!canContinue || verifyingNin}
              loading={verifyingNin}
            />
          </View>
        </KeyboardAvoidingView>
      </View>

      {/* View document sheet */}
      <Modal
        visible={!!viewSheet}
        transparent
        animationType="slide"
        onRequestClose={() => setViewSheet(null)}>
        <Pressable
          style={styles.viewSheetBackdrop}
          onPress={() => setViewSheet(null)}>
          <Pressable style={styles.viewSheetContent} onPress={() => {}}>
            {viewSheet ? (
              <>
                <View style={styles.viewSheetHeader}>
                  <Text style={styles.viewSheetTitle}>{viewSheet.label}</Text>
                  <Pressable onPress={() => setViewSheet(null)} hitSlop={8}>
                    <Ionicons name="close" size={24} color={Colors.black} />
                  </Pressable>
                </View>
                <Image
                  source={{ uri: viewSheet.uri }}
                  style={styles.viewSheetImage}
                  contentFit="cover"
                />
                <View style={styles.viewSheetCriteria}>
                  <Text style={styles.viewSheetCriteriaTitle}>
                    {viewSheet.criteriaTitle}
                  </Text>
                  {viewSheet.criteria.map((line) => (
                    <Text key={line} style={styles.viewSheetCriteriaText}>
                      • {line}
                    </Text>
                  ))}
                </View>
                <View style={styles.viewSheetActions}>
                  <View style={styles.flexHalf}>
                    <PrimaryButton
                      label="Change photo"
                      variant="secondary"
                      onPress={() => {
                        viewSheet.onChange(null);
                        setViewSheet(null);
                      }}
                    />
                  </View>
                  <View style={styles.flexHalf}>
                    <PrimaryButton
                      label="Looks good"
                      onPress={() => setViewSheet(null)}
                    />
                  </View>
                </View>
              </>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Loading sheet shown after Finish & Submit */}
      <Modal visible={submitting} transparent animationType="fade">
        <View style={styles.loadingBackdrop}>
          <View style={styles.loadingCard}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>Setting up</Text>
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
  closeBtn: {
    position: "absolute",
    right: Spacing.xl,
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
  asterisk: {
    color: "#ef4444",
    fontFamily: Fonts.bold,
    fontSize: 16,
  },
  // linkWrapper: {
  //   gap: 2,
  //   marginTop: -Spacing.sm,
  // },
  // linkText: {
  //   fontFamily: Fonts.semiBold,
  //   fontSize: 14,
  //   color: Colors.primary,
  //   textDecorationLine: "underline",
  // },
  helperText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
    lineHeight: 18,
  },
  uploadSection: {
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  uploadTitle: {
    fontFamily: Fonts.regular,
    fontSize: 18,
    color: Colors.black,
  },
  docSection: {
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
  },
  docTitle: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.black,
  },
  docDivider: {
    height: 1,
    backgroundColor: "#e6e6e6",
  },
  inlineLink: {
    fontFamily: Fonts.semiBold,
    color: Colors.primary,
    textDecorationLine: "underline",
  },
  row: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  flexHalf: {
    flex: 1,
  },
  docActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: Spacing.xs,
  },
  viewBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
  },
  viewBtnText: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.darkGray,
    textDecorationLine: "underline",
  },
  removeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
  },
  removeBtnText: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.danger,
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
  footer: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xl,
    paddingTop: Spacing.md,
  },
  // View document sheet
  viewSheetBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  viewSheetContent: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    padding: Spacing.xl,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  viewSheetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  viewSheetTitle: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.black,
  },
  viewSheetImage: {
    width: "100%",
    height: 240,
    borderRadius: Radius.md,
    backgroundColor: Colors.lightGray,
  },
  viewSheetCriteria: {
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  viewSheetCriteriaTitle: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
  },
  viewSheetCriteriaText: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.mutedText,
  },
  viewSheetActions: {
    flexDirection: "row",
    gap: Spacing.md,
    marginTop: Spacing.lg,
  },
});
