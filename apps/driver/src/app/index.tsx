import { router } from 'expo-router';

import { getMyProfile, getSession } from '@shedrives/api';
import { AnimatedSplash } from '@shedrives/ui/components/shared/animated-splash';

export default function SplashScreen() {
  // When the splash ends: no session → welcome. Signed in → home only if the
  // driver is approved AND still active; otherwise the review wall, which now
  // explains the exact state (pending, rejected, or deactivated by an inspector).
  const handleFinish = async () => {
    try {
      const session = await getSession();
      if (!session) {
        router.replace('/welcome');
        return;
      }
      const profile = await getMyProfile();
      const cleared = profile?.verification_status === 'verified' && profile?.is_active !== false;
      router.replace(cleared ? '/home' : '/under-review');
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
