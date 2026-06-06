import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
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

import { TextField } from "@shedrives/ui/components/auth/text-field";
import { PrimaryButton } from "@shedrives/ui/components/ui/primary-button";
import { Colors, Fonts, Radius, Spacing } from "@shedrives/ui/constants/theme";

import { FileUpload } from "@/components/auth/file-upload";
import { ImageUpload } from "@shedrives/ui/components/auth/image-upload";
import { Dropdown } from "@/components/shared/dropdown";
import { vehicleData, vehicleColors, vehicleYears } from "../data/onboarding";

type ViewSheetData = {
  uri: string;
  label: string;
  onChange: (uri: string | null) => void;
} | null;

// Auto-format DOB as DD/MM/YY (2-digit year) for consistent input.
function formatDob(text: string): string {
  const digits = text.replace(/\D/g, "").slice(0, 8);
  if (digits.length >= 5)
    return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
  if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2, 4)}`;
  return digits;
}

export default function KycScreen() {
  const [step, setStep] = useState<2 | 3 | 4>(2);

  // Personal Info (step 2)
  const [joinAs, setJoinAs] = useState("Car owner");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("");

  // Driver Info (step 3)
  const [licenseNumber, setLicenseNumber] = useState("");
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
  const [licensePhoto, setLicensePhoto] = useState<string | null>(null);

  // Vehicle Info (step 4)
  const [manufacturer, setManufacturer] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [color, setColor] = useState("");
  const [plate, setPlate] = useState("");
  const [interiorPhoto, setInteriorPhoto] = useState<string | null>(null);
  const [exteriorPhoto, setExteriorPhoto] = useState<string | null>(null);
  const [vehicleLicenseDoc, setVehicleLicenseDoc] = useState<string | null>(null);
  const [inspectionReport, setInspectionReport] = useState<string | null>(null);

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

  const handleBack = () => {
    if (step > 2) setStep((s) => (s - 1) as 2 | 3 | 4);
    else router.back();
  };

  const handleNext = () => {
    if (step === 2) setStep(3);
    else if (step === 3) setStep(4);
    else {
      // Finish — show loading sheet briefly, then route to the verification
      // wall (the account stays locked until an inspector approves it).
      setSubmitting(true);
      setTimeout(() => {
        setSubmitting(false);
        router.replace("/under-review");
      }, 1600);
    }
  };

  const isStep2Valid =
    firstName.trim().length > 0 && lastName.trim().length > 0;
  const isStep3Valid =
    licenseNumber.trim().length > 0 && !!profilePhoto && !!licensePhoto;
  const isStep4Valid =
    manufacturer.trim().length > 0 &&
    model.trim().length > 0 &&
    year.length === 4 &&
    color.trim().length > 0 &&
    plate.trim().length >= 3 &&
    !!interiorPhoto &&
    !!exteriorPhoto &&
    !!vehicleLicenseDoc;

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

                <View style={styles.linkWrapper}>
                  <Text style={styles.fieldLabel}>Have multiple vehicles?</Text>
                  <Pressable>
                    <Text style={styles.linkText}>
                      Sign up as a fleet owner →
                    </Text>
                  </Pressable>
                </View>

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
                    options={["Female"]}
                    onChange={setGender}
                    placeholder="Select gender"
                  />
                </View>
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
                    Please provide a clear driver&apos;s license (not expired)
                    showing the license number, your name, date of birth, and
                    expiry date (make sure all details are readable). You can
                    provide a JTB form in place of your driver&apos;s licence if
                    it is expired.
                  </Text>
                  <FileUpload
                    variant="compact"
                    value={licensePhoto}
                    onChange={setLicensePhoto}
                  />
                  {licensePhoto ? (
                    <View style={styles.docActions}>
                      <Pressable
                        style={styles.viewBtn}
                        onPress={() =>
                          setViewSheet({
                            uri: licensePhoto,
                            label: "Driver's license",
                            onChange: setLicensePhoto,
                          })
                        }
                        hitSlop={6}>
                        <Text style={styles.viewBtnText}>View photo</Text>
                      </Pressable>
                      <Pressable
                        style={styles.removeBtn}
                        onPress={() => setLicensePhoto(null)}
                        hitSlop={6}>
                        <Text style={styles.removeBtnText}>Remove</Text>
                      </Pressable>
                    </View>
                  ) : null}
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
                    If you don't know your vehicle model from the list then let us know at info@shedrives.ng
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
                  <FileUpload
                    variant="compact"
                    value={interiorPhoto}
                    onChange={setInteriorPhoto}
                  />
                </View>

                <View style={styles.docDivider} />

                <View style={styles.docSection}>
                  <Text style={styles.docTitle}>
                    Exterior Photo of your Vehicle{" "}
                    <Text style={styles.asterisk}>*</Text>
                  </Text>
                  <Text style={styles.helperText}>
                    Provide a clear exterior photo of your vehicle. Visit{" "}
                    <Text style={styles.inlineLink}>Sample Exterior Photo</Text>
                  </Text>
                  <FileUpload
                    variant="compact"
                    value={exteriorPhoto}
                    onChange={setExteriorPhoto}
                  />
                </View>

                <View style={styles.docDivider} />

                <View style={styles.docSection}>
                  <Text style={styles.docTitle}>
                    Vehicle License Certificate{" "}
                    <Text style={styles.asterisk}>*</Text>
                  </Text>
                  <Text style={styles.helperText}>
                    Upload the Vehicle License document of the car
                  </Text>
                  <FileUpload
                    variant="compact"
                    value={vehicleLicenseDoc}
                    onChange={setVehicleLicenseDoc}
                  />
                </View>

                <View style={styles.docDivider} />

                <View style={styles.docSection}>
                  <Text style={styles.docTitle}>Vehicle Inspection Report</Text>
                  <Text style={styles.helperText}>
                    Upload a clear inspection report (make sure all details are
                    readable). Visit{" "}
                    <Text style={styles.inlineLink}>Inspection Portal</Text>
                  </Text>
                  <FileUpload
                    variant="compact"
                    value={inspectionReport}
                    onChange={setInspectionReport}
                  />
                </View>
              </View>
            )}
          </ScrollView>

          <View style={styles.footer}>
            <PrimaryButton
              label={step === 4 ? "Finish & Submit" : "Continue"}
              onPress={handleNext}
              disabled={!canContinue}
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
                    Please make sure:
                  </Text>
                  <Text style={styles.viewSheetCriteriaText}>
                    • The document is fully visible and nothing is covering the
                    information
                  </Text>
                  <Text style={styles.viewSheetCriteriaText}>
                    • All information is clearly readable and evenly lit, with
                    no blur or glare
                  </Text>
                  <Text style={styles.viewSheetCriteriaText}>
                    • This is a real document, not a photo of a screen
                  </Text>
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
  linkWrapper: {
    gap: 2,
    marginTop: -Spacing.sm,
  },
  linkText: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.primary,
    textDecorationLine: "underline",
  },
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
