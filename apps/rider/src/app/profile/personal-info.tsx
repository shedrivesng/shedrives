import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getMyProfile, sendEmailVerification, updateMyProfile, type Profile } from '@shedrives/api';
import { TextField } from '@shedrives/ui/components/auth/text-field';
import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';
import { useEmailVerification } from '@shedrives/ui/lib/email-verification';

import { TabsHeader } from '@/components/shared/tabs-header';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
  const [sendingCode, setSendingCode] = useState(false);

  const [photo, setPhoto] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [emailDraft, setEmailDraft] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [nin, setNin] = useState('');
  const [kinName, setKinName] = useState('');
  const [kinPhone, setKinPhone] = useState('');
  const [kinRelationship, setKinRelationship] = useState('');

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
      // Seed the shared email-verification state from the DB.
      if (e && e !== email) setEmail(e);
      setVerified(p.email_verified);
    },
    [email, setEmail, setVerified],
  );

  // Load the signed-in user's profile on mount.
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
    // Changing the email un-verifies it; we re-verify the new address right after.
    const emailChanged = nextEmail !== (profile?.email ?? '');
    try {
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
      // Reflect the saved values locally + in the shared email state.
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
              email_verified: emailChanged ? false : prev.email_verified,
            }
          : prev,
      );
      setEmail(nextEmail);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setEditing(false);

      // Changing the email means it must be re-verified: send the email-change
      // code and take the rider to the verification screen for the new address.
      if (emailChanged) {
        setVerified(false);
        await sendEmailVerification(nextEmail);
        router.push('/verify-email');
      }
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

  // Send a fresh code to the already-saved email and go to the OTP screen. Used
  // when the rider's stored email is still unverified (email is no longer part
  // of sign-up, so this is how they verify an existing address).
  const handleVerifyEmail = async () => {
    if (!email || sendingCode) return;
    setSaveError(null);
    setSendingCode(true);
    try {
      await sendEmailVerification(email);
      router.push('/verify-email');
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : 'Could not send a verification code.');
    } finally {
      setSendingCode(false);
    }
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
      <TabsHeader
        title="Personal Info"
        showBack
        showSos={false}
        onBack={() => router.back()}
        rightSlot={headerRight}
      />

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

          {/* Avatar — display only. Editing lives on the Profile tab. */}
          {/* <View style={styles.avatarSection}>
            <View style={styles.staticAvatar}>
              {photo ? (
                <Image source={{ uri: photo }} style={styles.staticAvatarImage} contentFit="cover" />
              ) : (
                <Ionicons name="person" size={36} color={Colors.primary} />
              )}
            </View>
          </View> */}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Account details</Text>

            {editing ? (
              <TextField label="Full Name" value={name} onChangeText={setName} autoCapitalize="words" />
            ) : (
              <InfoRow label="Full Name" value={name} />
            )}

            {editing ? (
              <>
                <TextField
                  label="Email"
                  value={emailDraft}
                  onChangeText={setEmailDraft}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                <Text style={styles.readOnlyHint}>
                  Changing your email will send a verification code to the new address.
                </Text>
              </>
            ) : (
              <EmailRow
                email={email}
                verified={verified}
                sending={sendingCode}
                onVerify={handleVerifyEmail}
              />
            )}

            {/* Phone is the auth identity — read-only here (changing it needs
                a fresh OTP, a separate flow). */}
            <InfoRow label="Phone Number" value={phone} />
            {editing ? <Text style={styles.readOnlyHint}>To change your number, contact support.</Text> : null}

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

// Read-only email row with a verified / unverified badge. When the saved email
// is still unverified it offers a "Verify now" button that sends a code and
// opens the OTP screen (email verification lives here, not in sign-up).
function EmailRow({
  email,
  verified,
  sending,
  onVerify,
}: {
  email: string;
  verified: boolean;
  sending: boolean;
  onVerify: () => void;
}) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>Email</Text>
      <View style={styles.emailValueRow}>
        <Text style={styles.infoValue}>{email}</Text>
        <View style={styles.emailFooterRow}>
          <View style={styles.emailBadge}>
            <Ionicons
              name={verified ? 'checkmark-circle' : 'alert-circle-outline'}
              size={15}
              color={verified ? Colors.success : Colors.mutedText}
            />
            <Text style={[styles.emailBadgeText, { color: verified ? Colors.success : Colors.mutedText }]}>
              {verified ? 'Verified' : 'Unverified'}
            </Text>
          </View>
          {!verified && email ? (
            <Pressable onPress={onVerify} hitSlop={8} disabled={sending}>
              <Text style={styles.verifyLink}>{sending ? 'Sending…' : 'Verify now'}</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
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

  // Email row + verified badge
  emailValueRow: {
    gap: Spacing.xs,
  },
  emailFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  emailBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  verifyLink: {
    fontFamily: Fonts.bold,
    fontSize: 13,
    color: Colors.primary,
  },
  emailBadgeText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
  },

  addressInput: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
});
