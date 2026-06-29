import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ActivityIndicator, Alert, Modal, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { uploadAvatar, uploadSelfie } from '@shedrives/api';
import { VerificationPhoto } from '@shedrives/ui/components/auth/verification-photo';
import { ScreenHeader } from '@shedrives/ui/components/shared/screen-header';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

import { markFaceDone } from '@/lib/onboarding';

export default function FaceVerificationScreen() {
  const [uploading, setUploading] = useState(false);

  // Upload the captured selfie, then move on to KYC. We store two copies: a
  // PRIVATE one for SheDrives review (selfie_url) and a PUBLIC one that becomes
  // the rider's permanent profile picture (avatar_url) — riders can't pick their
  // own photo, so the verification selfie IS the avatar. The rider check is
  // "soft", so a failed upload warns but doesn't trap the user mid-onboarding.
  const handleDone = async (_uri: string, base64?: string | null) => {
    if (uploading) return;
    setUploading(true);
    try {
      if (base64) {
        await uploadSelfie({ base64, contentType: 'image/jpeg' });
        await uploadAvatar({ base64, contentType: 'image/jpeg' });
      }
    } catch (e) {
      Alert.alert(
        'Could not save your photo',
        (e instanceof Error ? e.message : 'Please try again later.') +
          '\n\nYou can continue for now.',
      );
    } finally {
      // Remember the selfie step is behind us (the rider check is soft, so we
      // mark it even if the upload failed) so a resume lands on KYC, not here.
      await markFaceDone();
      setUploading(false);
      router.replace('/kyc');
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <ScreenHeader title="Take a photo" onBack={() => router.back()} />
      <VerificationPhoto
        onDone={handleDone}
        description="Take a clear, live selfie. We use this to verify your identity, and it becomes your SheDrives profile picture — so look straight at the camera."
      />

      <Modal visible={uploading} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.card}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.cardText}>Saving your photo…</Text>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.xxl,
    paddingHorizontal: Spacing.xxxl,
    alignItems: 'center',
    gap: Spacing.md,
    minWidth: 180,
  },
  cardText: {
    fontFamily: Fonts.semiBold,
    fontSize: 16,
    color: Colors.black,
  },
});
