import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ToastProvider } from '@shedrives/ui/components/shared/toast';
import { EmailVerificationProvider } from '@shedrives/ui/lib/email-verification';

import { driverProfile } from '@/data/profile';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ToastProvider>
        <EmailVerificationProvider
          initialEmail={driverProfile.email}
          initialVerified={driverProfile.emailVerified}>

        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="welcome" />
          <Stack.Screen name="login" />
          <Stack.Screen name="sign-up" />
          <Stack.Screen name="choose-verification" />
          <Stack.Screen name="verify-otp" />
          <Stack.Screen name="face-verification" />
          <Stack.Screen name="kyc" />
          <Stack.Screen name="under-review" options={{ gestureEnabled: false }} />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="payment" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="rides/[id]" />
          <Stack.Screen name="chat/[id]" />
          <Stack.Screen name="active-ride" />
          <Stack.Screen name="ride-summary" />
          <Stack.Screen name="scheduled-rides" />
          <Stack.Screen name="legal" />
          <Stack.Screen name="personal-info" />
          <Stack.Screen name="verify-email" />
          <Stack.Screen name="terms" />
          <Stack.Screen name="contact-support" />
          <Stack.Screen name="driver-score" />
          <Stack.Screen name="star-rating" />
          <Stack.Screen name="report-rider" />
          <Stack.Screen name="refer-drivers" />
          <Stack.Screen name="trusted-contacts" />
        </Stack>
        </EmailVerificationProvider>
        </ToastProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
