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
import { EmailVerificationProvider } from '@shedrives/ui/lib/email-verification';
import { ToastProvider } from '@shedrives/ui/components/shared/toast';

import { USER_PROFILE } from '@/data/profile';
import { isFaceDone } from '@/lib/onboarding';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  // The animated splash overlays the navigator until its reveal finishes; we
  // drop it once `splashDone` flips so it never re-shows on later navigation.
  const [splashDone, setSplashDone] = useState(false);

  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  // The animated splash hides the native splash itself, once its first frame is
  // painted — that seamless handoff is the whole point, so we don't hide it here.

  // Decide where to land and navigate there while the logo still shows, so the
  // real screen is mounted behind the overlay before the reveal opens onto it.
  // Decide where to land and navigate there while the logo still shows.
  //   No session                       → onboarding
  //   Signed in, no phone (Google)     → link-phone first
  //   KYC submitted (kyc_completed_at) → home
  //   Account created but KYC NOT yet  → resume onboarding (selfie / KYC), NOT
  //                                      home. The account exists from OTP on, so
  //                                      without this a rider who quit mid-sign-up
  //                                      would land in the app with no details.
  const prepareDestination = async () => {
    try {
      const session = await getSession();
      if (!session) {
        router.replace('/onboarding');
        return;
      }
      // A Google user who hasn't added a phone yet must finish that first — phone
      // is the canonical id for rides, SOS and the denylist.
      if (!session.user?.phone) {
        router.replace('/link-phone');
        return;
      }
      const profile = await getMyProfile();
      // A DRIVER session must never live in the rider app (both apps share one
      // auth pool) — sign it out rather than resume it.
      if (profile && profile.role !== 'rider') {
        await signOut();
        router.replace('/onboarding');
        return;
      }
      if (profile?.kyc_completed_at) {
        router.replace('/home');
      } else {
        // Mid-sign-up: continue where they stopped. Skip the selfie step only if
        // it was already done; the KYC form restores its own saved inputs/step.
        router.replace((await isFaceDone()) ? '/kyc' : '/face-verification');
      }
    } catch {
      router.replace('/onboarding');
    }
  };

  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ToastProvider>
          <EmailVerificationProvider
            initialEmail={USER_PROFILE.email}
            initialVerified={USER_PROFILE.emailVerified}>
            <View style={{ flex: 1 }}>
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="index" />
                <Stack.Screen name="onboarding" />
                <Stack.Screen name="login" />
                <Stack.Screen name="sign-up" />
                <Stack.Screen name="verify-otp" />
                <Stack.Screen name="auth-callback" />
                <Stack.Screen name="link-phone" />
                <Stack.Screen name="verify-email" />
                {/* Once verified, the rider can't swipe back into KYC or the auth
                    screens - these are the post-login "home base". */}
                <Stack.Screen name="kyc" options={{ gestureEnabled: false }} />
                <Stack.Screen name="(tabs)" options={{ gestureEnabled: false }} />
              </Stack>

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
