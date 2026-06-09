import { router } from 'expo-router';

import { getSession } from '@shedrives/api';
import { AnimatedSplash } from '@shedrives/ui/components/shared/animated-splash';

export default function SplashScreen() {
  // When the splash animation ends, send returning (signed-in) users straight
  // into the app; everyone else starts at onboarding.
  const handleFinish = async () => {
    try {
      const session = await getSession();
      router.replace(session ? '/home' : '/onboarding');
    } catch {
      router.replace('/onboarding');
    }
  };

  return (
    <AnimatedSplash
      logo={require('@/assets/images/logo-bw.png')}
      onFinish={handleFinish}
    />
  );
}
