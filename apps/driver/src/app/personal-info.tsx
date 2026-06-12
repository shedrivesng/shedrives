import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  getMyProfile,
  removeAvatar,
  sendEmailVerification,
  updateMyProfile,
  uploadAvatar,
  type Profile,
} from '@shedrives/api';
import { ImageUpload } from '@shedrives/ui/components/auth/image-upload';
import { TextField } from '@shedrives/ui/components/auth/text-field';
import { ScreenHeader } from '@shedrives/ui/components/shared/screen-header';
import { OutlineButton } from '@shedrives/ui/components/ui/outline-button';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { useEmailVerification } from '@shedrives/ui/lib/email-verification';

import { readUpload } from '@/lib/files';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type SheetMode = 'confirm' | 'edit';

export default function PersonalInfoScreen() {
  const { email, setEmail, verified, setVerified } = useEmailVerification();

  // The last-saved profile from the DB. Field state below is seeded from it and
  // reset back to it on Cancel.
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [photo, setPhoto] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [emailDraft, setEmailDraft] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [nin, setNin] = useState('');
  const [kinName, setKinName] = useState('');
  const [kinPhone, setKinPhone] = useState('');
  const [kinRelationship, setKinRelationship] = useState('');

  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetMode, setSheetMode] = useState<SheetMode>('confirm');
  const [sheetEmail, setSheetEmail] = useState(email);

  // Copy a profile's values into the editable field state.
  const applyProfile = useCallback(
    (p: Profile) => {
      setPhoto(p.avatar_url);
      setName(p.full_name ?? '');
      setPhone(p.phone ?? '');
      setAddress(p.home_address ?? '');
      setNin(p.nin ?? '');
      setKinName(p.next_of_kin_name ?? '');
      setKinPhone(p.next_of_kin_phone ?? '');
      setKinRelationship(p.next_of_kin_relationship ?? '');
      const e = p.email ?? '';
      setEmailDraft(e);
      if (e && e !== email) setEmail(e);
      setVerified(p.email_verified);
    },
    [email, setEmail, setVerified],
  );

  // Load the signed-in driver's profile on mount.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const p = await getMyProfile();
        if (!active) return;
        if (!p) {
          setLoadError('We could not load your profile. Please sign in again.');
          return;
        }
        setProfile(p);
        applyProfile(p);
      } catch (e) {
        if (active) setLoadError(e instanceof Error ? e.message : 'Failed to load your profile.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Phone is the auth identity — changing it needs OTP re-verification, so it's
  // read-only here and excluded from the save validation.
  const canSave =
    name.trim().length >= 2 &&
    EMAIL_RE.test(emailDraft.trim()) &&
    address.trim().length >= 3 &&
    nin.trim().length === 11 &&
    kinName.trim().length >= 2 &&
    kinPhone.trim().length >= 5 &&
    kinRelationship.trim().length >= 2;

  const startEdit = () => {
    setSaveError(null);
    setEmailDraft(email || emailDraft);
    setEditing(true);
  };

  const handleSave = async () => {
    if (!canSave || saving) return;
    setSaveError(null);
    setSaving(true);
    const nextEmail = emailDraft.trim();
    const emailChanged = nextEmail !== (profile?.email ?? '');
    try {
      // Avatar: upload a newly-picked photo, or clear a removed one. uploadAvatar
      // / removeAvatar persist avatar_url themselves and return the new URL.
      let nextAvatar = profile?.avatar_url ?? null;
      if (photo !== (profile?.avatar_url ?? null)) {
        if (!photo) {
          await removeAvatar();
          nextAvatar = null;
        } else {
          const file = await readUpload(photo);
          nextAvatar = await uploadAvatar({ base64: file.base64, contentType: file.contentType });
        }
      }

      await updateMyProfile({
        full_name: name.trim(),
        email: nextEmail,
        home_address: address.trim(),
        nin: nin.trim(),
        next_of_kin_name: kinName.trim(),
        next_of_kin_phone: kinPhone.trim(),
        next_of_kin_relationship: kinRelationship.trim(),
        ...(emailChanged ? { email_verified: false } : {}),
      });

      setProfile((prev) =>
        prev
          ? {
              ...prev,
              full_name: name.trim(),
              email: nextEmail,
              home_address: address.trim(),
              nin: nin.trim(),
              next_of_kin_name: kinName.trim(),
              next_of_kin_phone: kinPhone.trim(),
              next_of_kin_relationship: kinRelationship.trim(),
              avatar_url: nextAvatar,
              email_verified: emailChanged ? false : prev.email_verified,
            }
          : prev,
      );
      setPhoto(nextAvatar);
      setEmail(nextEmail);
      if (emailChanged) setVerified(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setEditing(false);
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : 'Could not save your changes. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (profile) applyProfile(profile);
    setSaveError(null);
    setEditing(false);
  };

  const openVerifySheet = () => {
    if (verified) return;
    Haptics.selectionAsync();
    setSheetEmail(email);
    setSheetMode('confirm');
    setSheetOpen(true);
  };

  const closeSheet = () => setSheetOpen(false);

  // Kick off the email-change OTP, then go to the code screen.
  const startVerification = async (target: string) => {
    try {
      await sendEmailVerification(target);
      setSheetOpen(false);
      router.push('/verify-email');
    } catch (e) {
      Alert.alert('Could not send code', e instanceof Error ? e.message : 'Please try again.');
    }
  };

  const handleConfirmYes = () => {
    startVerification(email);
  };

  const handleConfirmNo = () => {
    setSheetEmail(email);
    setSheetMode('edit');
  };

  const handleSendNewEmail = () => {
    const trimmed = sheetEmail.trim();
    if (!EMAIL_RE.test(trimmed)) return;
    setEmail(trimmed);
    setEmailDraft(trimmed);
    startVerification(trimmed);
  };

  const headerRight =
    loading || loadError ? null : editing ? (
      <View style={styles.headerActions}>
        <Pressable onPress={handleCancel} hitSlop={8} disabled={saving}>
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
        <Pressable onPress={handleSave} hitSlop={8} disabled={!canSave || saving}>
          <Text style={[styles.saveText, (!canSave || saving) && styles.saveDisabled]}>
            {saving ? 'Saving…' : 'Save'}
          </Text>
        </Pressable>
      </View>
    ) : (
      <Pressable onPress={startEdit} hitSlop={8}>
        <Text style={styles.editText}>Edit</Text>
      </Pressable>
    );

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <ScreenHeader title="Personal Info" onBack={() => router.back()} rightSlot={headerRight} />

      {loading ? (
        <View style={styles.centerFill}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : loadError ? (
        <View style={styles.centerFill}>
          <Text style={styles.loadErrorText}>{loadError}</Text>
        </View>
      ) : (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>

            {saveError ? <Text style={styles.saveErrorText}>{saveError}</Text> : null}

            {/* Avatar */}
            <View style={styles.avatarSection}>
              {editing ? (
                <ImageUpload
                  variant="avatar"
                  label="Tap to change photo"
                  value={photo}
                  onChange={setPhoto}
                />
              ) : (
                <View style={styles.staticAvatar}>
                  {photo ? (
                    <Image source={{ uri: photo }} style={styles.staticAvatarImage} contentFit="cover" />
                  ) : (
                    <Ionicons name="person" size={36} color={Colors.primary} />
                  )}
                </View>
              )}
            </View>

            {/* Email verified switch */}
            <View style={styles.verifyRow}>
              <Text style={styles.verifyLabel}>Verified Email</Text>
              <Switch
                value={verified}
                onValueChange={(next) => {
                  if (next && !verified) openVerifySheet();
                }}
                trackColor={{ true: Colors.primary, false: '#dcd7da' }}
                thumbColor={Colors.white}
                ios_backgroundColor="#dcd7da"
              />
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Account details</Text>

              {editing ? (
                <TextField label="Full Name" value={name} onChangeText={setName} autoCapitalize="words" />
              ) : (
                <InfoRow label="Full Name" value={name} />
              )}

              {editing ? (
                <TextField
                  label="Email"
                  value={emailDraft}
                  onChangeText={setEmailDraft}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              ) : (
                <InfoRow label="Email" value={email} />
              )}

              {/* Phone is the auth identity — read-only here (changing it needs a
                  fresh OTP, a separate flow). */}
              <InfoRow label="Phone Number" value={phone} />
              {editing ? (
                <Text style={styles.readOnlyHint}>To change your number, contact support.</Text>
              ) : null}

              {editing ? (
                <TextField
                  label="Home Address"
                  value={address}
                  onChangeText={setAddress}
                  placeholder="Street, city, state"
                  autoCapitalize="words"
                  multiline
                  style={styles.addressInput}
                />
              ) : (
                <InfoRow label="Home Address" value={address} />
              )}

              {editing ? (
                <TextField
                  label="National Identification Number (NIN)"
                  value={nin}
                  onChangeText={setNin}
                  keyboardType="number-pad"
                  maxLength={11}
                />
              ) : (
                <InfoRow label="NIN" value={nin} />
              )}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Next of kin</Text>

              {editing ? (
                <TextField label="Full Name" value={kinName} onChangeText={setKinName} autoCapitalize="words" />
              ) : (
                <InfoRow label="Full Name" value={kinName} />
              )}

              {editing ? (
                <TextField label="Phone Number" value={kinPhone} onChangeText={setKinPhone} keyboardType="phone-pad" />
              ) : (
                <InfoRow label="Phone Number" value={kinPhone} />
              )}

              {editing ? (
                <TextField
                  label="Relationship"
                  value={kinRelationship}
                  onChangeText={setKinRelationship}
                  autoCapitalize="words"
                  placeholder="e.g. Sister, Mother, Friend"
                />
              ) : (
                <InfoRow label="Relationship" value={kinRelationship} />
              )}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      {/* Verify sheet */}
      <Modal visible={sheetOpen} transparent animationType="slide" onRequestClose={closeSheet}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.sheetAvoider}>
          <Pressable style={styles.sheetBackdrop} onPress={closeSheet}>
            <Pressable style={styles.sheet} onPress={() => {}}>
              <View style={styles.sheetHandle} />

              {sheetMode === 'confirm' ? (
                <>
                  <Text style={styles.sheetTitle}>Is this your email?</Text>
                  <Text style={styles.sheetEmail}>{email}</Text>
                  <View style={styles.sheetActions}>
                    <PrimaryButton label="Yes, send code" onPress={handleConfirmYes} />
                    <OutlineButton label="No, change email" onPress={handleConfirmNo} fullWidth />
                  </View>
                </>
              ) : (
                <>
                  <Text style={styles.sheetTitle}>Update your email</Text>
                  <Text style={styles.sheetSubtitle}>
                    We&apos;ll send a 6-digit verification code to the new address.
                  </Text>
                  <TextField
                    label="New email"
                    value={sheetEmail}
                    onChangeText={setSheetEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoFocus
                  />
                  <View style={styles.sheetActions}>
                    <PrimaryButton
                      label="Send code"
                      onPress={handleSendNewEmail}
                      disabled={!EMAIL_RE.test(sheetEmail.trim())}
                    />
                  </View>
                </>
              )}
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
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
  centerFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
  },
  loadErrorText: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.danger,
    textAlign: 'center',
  },
  saveErrorText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.danger,
    textAlign: 'center',
  },
  readOnlyHint: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
    marginTop: -Spacing.sm,
  },
  scroll: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xl,
    gap: Spacing.lg,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
  },
  editText: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.primary,
  },
  cancelText: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    color: Colors.mutedText,
  },
  saveText: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.primary,
  },
  saveDisabled: {
    color: Colors.mutedText,
  },

  // Avatar
  avatarSection: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
  },
  staticAvatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: Colors.pillBackground,
    borderWidth: 2,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  staticAvatarImage: {
    width: '100%',
    height: '100%',
  },

  // Sections
  section: {
    gap: Spacing.md,
  },
  sectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: Colors.darkGray,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },

  // Info rows (read-only)
  infoRow: {
    gap: 4,
  },
  infoLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    letterSpacing: 0.4,
    color: Colors.mutedText,
    textTransform: 'uppercase',
  },
  infoValue: {
    fontFamily: Fonts.regular,
    fontSize: 16,
    color: Colors.black,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.inputBorder,
  },

  // Verify switch row
  verifyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
  },
  verifyLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.black,
  },

  addressInput: {
    minHeight: 72,
    textAlignVertical: 'top',
  },

  // Verify sheet
  sheetAvoider: {
    flex: 1,
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxl,
    gap: Spacing.lg,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#e0d7db',
    marginBottom: Spacing.sm,
  },
  sheetTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 22,
    color: Colors.black,
  },
  sheetSubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.mutedText,
  },
  sheetEmail: {
    fontFamily: Fonts.semiBold,
    fontSize: 16,
    color: Colors.primary,
  },
  sheetActions: {
    gap: Spacing.md,
    marginTop: Spacing.sm,
  },
});
