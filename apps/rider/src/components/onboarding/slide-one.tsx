import { OnboardingSlide } from './onboarding-slide';

type Props = {
  onCta: () => void;
};

export function SlideOne({ onCta }: Props) {
  return (
    <OnboardingSlide
      image={require('@/assets/images/onboarding1.webp')}
      title={'Driven by Safety,\nPowered by Women'}
      description="Experience the gold standard in female-focused transportation. Luxury meets security in every mile."
      onCta={onCta}
    />
  );
}
