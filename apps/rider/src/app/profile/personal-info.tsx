import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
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

import { ImageUpload } from '@shedrives/ui/components/auth/image-upload';
import { TextField } from '@shedrives/ui/components/auth/text-field';
import { OutlineButton } from '@shedrives/ui/components/ui/outline-button';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { useEmailVerification } from '@shedrives/ui/lib/email-verification';

import { TabsHeader } from '@/components/shared/tabs-header';
import { USER_PROFILE } from '@/data/profile';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type SheetMode = 'confirm' | 'edit';

export default function PersonalInfoScreen() {
  const { email, setEmail, verified } = useEmailVerification();

  const [editing, setEditing] = useState(false);
  const [photo, setPhoto] = useState<string | null>(USER_PROFILE.photoUri);
  const [name, setName] = useState(USER_PROFILE.name);
  const [emailDraft, setEmailDraft] = useState(email);
  const [phone, setPhone] = useState(USER_PROFILE.phone);
  const [address, setAddress] = useState(USER_PROFILE.address);
  const [nin, setNin] = useState(USER_PROFILE.nin);
  const [kinName, setKinName] = useState(USER_PROFILE.nextOfKin.name);
  const [kinPhone, setKinPhone] = useState(USER_PROFILE.nextOfKin.phone);
  const [kinRelationship, setKinRelationship] = useState(USER_PROFILE.nextOfKin.relationship);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetMode, setSheetMode] = useState<SheetMode>('confirm');
  const [sheetEmail, setSheetEmail] = useState(email);

  const canSave =
    name.trim().length >= 2 &&
    EMAIL_RE.test(emailDraft.trim()) &&
    phone.trim().length >= 5 &&
    address.trim().length >= 3 &&
    nin.trim().length === 11 &&
    kinName.trim().length >= 2 &&
    kinPhone.trim().length >= 5 &&
    kinRelationship.trim().length >= 2;

  const startEdit = () => {
    setEmailDraft(email);
    setEditing(true);
  };

  const handleSave = () => {
    if (!canSave) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setEmail(emailDraft.trim());
    // TODO: persist other fields
    setEditing(false);
  };

  const handleCancel = () => {
    setPhoto(USER_PROFILE.photoUri);
    setName(USER_PROFILE.name);
    setEmailDraft(email);
    setPhone(USER_PROFILE.phone);
    setAddress(USER_PROFILE.address);
    setNin(USER_PROFILE.nin);
    setKinName(USER_PROFILE.nextOfKin.name);
    setKinPhone(USER_PROFILE.nextOfKin.phone);
    setKinRelationship(USER_PROFILE.nextOfKin.relationship);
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

  const handleConfirmYes = () => {
    setSheetOpen(false);
    router.push('/verify-email');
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
    setSheetOpen(false);
    router.push('/verify-email');
  };

  const headerRight = editing ? (
    <View style={styles.headerActions}>
      <Pressable onPress={handleCancel} hitSlop={8}>
        <Text style={styles.cancelText}>Cancel</Text>
      </Pressable>
      <Pressable onPress={handleSave} hitSlop={8} disabled={!canSave}>
        <Text style={[styles.saveText, !canSave && styles.saveDisabled]}>Save</Text>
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

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>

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

            {editing ? (
              <TextField label="Phone Number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
            ) : (
              <InfoRow label="Phone Number" value={phone} />
            )}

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
    color: Colors.primary,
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
