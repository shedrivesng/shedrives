import { router } from 'expo-router';

import { getMyProfile, getSession } from '@shedrives/api';
import { AnimatedSplash } from '@shedrives/ui/components/shared/animated-splash';

export default function SplashScreen() {
  // When the splash ends: no session → welcome. Signed in → home if the driver
  // is approved, otherwise the review wall (the account stays locked until an
  // inspector approves it).
  const handleFinish = async () => {
    try {
      const session = await getSession();
      if (!session) {
        router.replace('/welcome');
        return;
      }
      const profile = await getMyProfile();
      router.replace(profile?.verification_status === 'verified' ? '/home' : '/under-review');
    } catch {
      router.replace('/welcome');
    }
  };

  return (
    <AnimatedSplash
      logo={require('@/assets/images/logo-bw.png')}
      onFinish={handleFinish}
    />
  );
}
