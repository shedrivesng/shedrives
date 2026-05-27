import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

type Props = {
  onCta: () => void;
};

export function SlideOne({ onCta }: Props) {
  const { width } = useWindowDimensions();

  return (
    <View style={[styles.slide, { width }]}>
      <Image
        source={require('@/assets/images/onboarding1.jpg')}
        style={styles.hero}
        contentFit="cover"
      />

      <View style={styles.card}>
        <Text style={styles.title}>{'Driven by Safety,\nPowered by Women'}</Text>
        <Text style={styles.description}>
          Experience the gold standard in female-focused transportation. Luxury meets security in
          every mile.
        </Text>
      </View>

      <View style={styles.ctaWrap}>
        <PrimaryButton
          label="Next"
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
  },
});
