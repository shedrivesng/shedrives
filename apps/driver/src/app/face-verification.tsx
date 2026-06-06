import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FaceScanner } from '@shedrives/ui/components/auth/face-scanner';
import { ScreenHeader } from '@shedrives/ui/components/shared/screen-header';
import { Colors } from '@shedrives/ui/constants/theme';

export default function FaceVerificationScreen() {
  const { phone, name } = useLocalSearchParams<{ phone?: string; name?: string }>();

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <ScreenHeader title="Face verification" onBack={() => router.back()} />
      <FaceScanner onDone={() => router.replace({ pathname: '/kyc', params: { phone, name } })} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
});
