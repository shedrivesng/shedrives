import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { Stack, router } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useState } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { getMyProfile, getSession, signOut } from '@shedrives/api';
import { AnimatedSplash } from '@shedrives/ui/components/shared/animated-splash';
import { ToastProvider } from '@shedrives/ui/components/shared/toast';
import { EmailVerificationProvider } from '@shedrives/ui/lib/email-verification';

import { TrialChrome } from '@/components/trial-chrome';
import { driverProfile } from '@/data/profile';
import { isFaceDone } from '@/lib/onboarding-draft';
import { useRequestChimeWatch } from '@/lib/use-request-chime-watch';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  // The animated splash overlays the navigator until its reveal finishes; we
  // drop it once `splashDone` flips so it never re-shows on later navigation.
  const [splashDone, setSplashDone] = useState(false);

  // App-wide: chime on new ride requests whatever screen the driver is on.
  // Inert while offline/on-break (and before sign-in, when its fetches fail).
  useRequestChimeWatch();

  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  // The animated splash hides the native splash itself, once its first frame is
  // painted — that seamless handoff is the whole point, so we don't hide it here.

  // Decide where to land and navigate there while the logo still shows.
  //   No session                         → welcome
  //   Verified & active                  → home
  //   KYC submitted (kyc_completed_at)   → under-review wall (pending/rejected/deactivated)
  //   Account created but KYC NOT yet    → resume the onboarding form, NOT the wall.
  // The account exists from OTP onward (before KYC), so without the last case a
  // driver who quit mid-sign-up would wrongly see "verification in progress".
  const prepareDestination = async () => {
    try {
      const session = await getSession();
      if (!session) {
        router.replace('/welcome');
        return;
      }
      const profile = await getMyProfile();
      // A RIDER session must never live in the driver app (both apps share one
      // auth pool) — sign it out rather than resume it.
      if (profile && profile.role !== 'driver') {
        await signOut();
        router.replace('/welcome');
        return;
      }
      const cleared =
        profile?.verification_status === 'verified' && profile?.is_active !== false;
      if (cleared) {
        router.replace('/home');
      } else if (profile?.kyc_completed_at) {
        router.replace('/under-review');
      } else {
        // Mid-sign-up: continue where they stopped. Skip the selfie step only if
        // it was already done; the KYC form restores its own saved inputs/step.
        router.replace((await isFaceDone()) ? '/kyc' : '/face-verification');
      }
    } catch {
      router.replace('/welcome');
    }
  };

  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ToastProvider>
        <EmailVerificationProvider
          initialEmail={driverProfile.email}
          initialVerified={driverProfile.emailVerified}>

        <View style={{ flex: 1 }}>
        <TrialChrome>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="welcome" />
          <Stack.Screen name="login" />
          <Stack.Screen name="sign-up" />
          <Stack.Screen name="verify-otp" />
          <Stack.Screen name="auth-callback" />
          <Stack.Screen name="face-verification" />
          <Stack.Screen name="kyc" />
          <Stack.Screen name="under-review" options={{ gestureEnabled: false }} />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="payment" />
          <Stack.Screen name="my-vehicle" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="rides/[id]" />
          <Stack.Screen name="ride-confirm/[id]" />
          <Stack.Screen name="go-to-pickup/[id]" />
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
        </TrialChrome>

        {!splashDone && (
          <AnimatedSplash
            logo={require('@/assets/images/logo-bw.png')}
            onReady={prepareDestination}
            onFinish={() => setSplashDone(true)}
          />
        )}
        </View>
        </EmailVerificationProvider>
        </ToastProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
