import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import type { ImageSourcePropType } from 'react-native';

import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

type Props = {
  image: ImageSourcePropType;
  // Title may contain a "\n" to control line breaks.
  title: string;
  description: string;
  ctaLabel?: string;
  onCta: () => void;
};

// Shared onboarding slide layout so every slide reads as a sibling: a full-bleed
// hero image with a floating white card overlapping its bottom edge (title +
// description), and the CTA pinned below. Slides differ only in image and copy.
export function OnboardingSlide({ image, title, description, ctaLabel = 'Next', onCta }: Props) {
  const { width } = useWindowDimensions();

  return (
    <View style={[styles.slide, { width }]}>
      <Image source={image} style={styles.hero} contentFit="cover" />

      <View style={styles.card}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
      </View>

      <View style={styles.ctaWrap}>
        <PrimaryButton
          label={ctaLabel}
          onPress={onCta}
          trailingIcon={<Ionicons name="arrow-forward" size={18} color={Colors.white} />}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  slide: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  hero: {
    flex: 1,
  },
  card: {
    marginHorizontal: Spacing.xl,
    marginTop: -120,
    padding: Spacing.xl,
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    gap: Spacing.md,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 16,
    elevation: 4,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 30,
    lineHeight: 36,
    color: Colors.primary,
  },
  description: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.mutedText,
  },
  ctaWrap: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.xl,
  },
});
