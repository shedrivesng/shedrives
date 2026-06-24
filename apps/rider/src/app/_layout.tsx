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

import { getSession } from '@shedrives/api';
import { AnimatedSplash } from '@shedrives/ui/components/shared/animated-splash';
import { EmailVerificationProvider } from '@shedrives/ui/lib/email-verification';
import { ToastProvider } from '@shedrives/ui/components/shared/toast';

import { USER_PROFILE } from '@/data/profile';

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
  const prepareDestination = async () => {
    try {
      const session = await getSession();
      if (!session) {
        router.replace('/onboarding');
        return;
      }
      // A Google user who hasn't added a phone yet must finish that first — phone
      // is the canonical id for rides, SOS and the denylist.
      router.replace(session.user?.phone ? '/home' : '/link-phone');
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
                <Stack.Screen name="link-phone" />
                <Stack.Screen name="verify-email" />
                {/* Once verified, the rider can't swipe back into KYC or the auth
                    screens — these are the post-login "home base". */}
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
