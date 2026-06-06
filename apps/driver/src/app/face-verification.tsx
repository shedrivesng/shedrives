import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { VerificationPhoto } from '@shedrives/ui/components/auth/verification-photo';
import { ScreenHeader } from '@shedrives/ui/components/shared/screen-header';
import { Colors } from '@shedrives/ui/constants/theme';

export default function FaceVerificationScreen() {
  const { phone, name } = useLocalSearchParams<{ phone?: string; name?: string }>();

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <ScreenHeader title="Take a photo" onBack={() => router.back()} />
      {/* TODO: upload the captured photo for the super-admin to review once a
          backend exists. For now we just proceed to KYC. */}
      <VerificationPhoto
        onDone={() => router.replace({ pathname: '/kyc', params: { phone, name } })}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
});
