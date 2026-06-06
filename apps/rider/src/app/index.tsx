import { router } from 'expo-router';

import { AnimatedSplash } from '@shedrives/ui/components/shared/animated-splash';

export default function SplashScreen() {
  return (
    <AnimatedSplash
      logo={require('@/assets/images/logo-bw.png')}
      onFinish={() => router.replace('/onboarding')}
    />
  );
}
