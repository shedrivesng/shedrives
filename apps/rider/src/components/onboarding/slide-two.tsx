import { OnboardingSlide } from './onboarding-slide';

type Props = {
  onCta: () => void;
};

export function SlideTwo({ onCta }: Props) {
  return (
    <OnboardingSlide
      image={require('@/assets/images/onboarding2.webp')}
      title={'Verified Female\nDrivers Only'}
      description="Your peace of mind is our priority. Every driver on SheDrives undergoes a rigorous background check and verification to ensure a safe, women-only environment."
      onCta={onCta}
    />
  );
}
