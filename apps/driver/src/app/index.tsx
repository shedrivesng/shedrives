import { router } from 'expo-router';

import { AnimatedSplash } from '@shedrives/ui/components/shared/animated-splash';

export default function SplashScreen() {
  // In a real app we'd check auth state here before routing.
  return (
    <AnimatedSplash
      logo={require('@/assets/images/logo-bw.png')}
      onFinish={() => router.replace('/welcome')}
    />
  );
}
