import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ActivityIndicator, Alert, Modal, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { uploadSelfie } from '@shedrives/api';
import { VerificationPhoto } from '@shedrives/ui/components/auth/verification-photo';
import { ScreenHeader } from '@shedrives/ui/components/shared/screen-header';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

import { markFaceDone } from '@/lib/onboarding-draft';

export default function FaceVerificationScreen() {
  const { phone, name } = useLocalSearchParams<{ phone?: string; name?: string }>();
  const [uploading, setUploading] = useState(false);

  // Upload the selfie to the private verification bucket (reviewed by the
  // SheDrives team), then continue to KYC. A failed upload warns but doesn't
  // block — drivers are gated by manual review afterwards anyway.
  const handleDone = async (_uri: string, base64?: string | null) => {
    if (uploading) return;
    setUploading(true);
    try {
      if (base64) await uploadSelfie({ base64, contentType: 'image/jpeg' });
      // Remember the selfie was done so a resumed sign-up skips this step.
      await markFaceDone();
    } catch (e) {
      Alert.alert(
        'Could not save your photo',
        (e instanceof Error ? e.message : 'Please try again later.') + '\n\nYou can continue for now.',
      );
    } finally {
      setUploading(false);
      router.replace({ pathname: '/kyc', params: { phone, name } });
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <ScreenHeader title="Take a photo" onBack={() => router.back()} />
      <VerificationPhoto onDone={handleDone} />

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
