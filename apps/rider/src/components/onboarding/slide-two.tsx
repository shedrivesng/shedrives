import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { FeatureCard } from '@shedrives/ui/components/ui/feature-card';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

type Props = {
  onCta: () => void;
};

export function SlideTwo({ onCta }: Props) {
  const { width } = useWindowDimensions();

  return (
    <View style={[styles.slide, { width }]}>
      <Image
        source={require('@/assets/images/onboarding2.png')}
        style={styles.hero}
        contentFit="cover"
      />

      <View style={styles.body}>
        <View style={styles.topContent}>
          <View style={styles.shieldBadge}>
            <Ionicons name="shield-checkmark" size={20} color={Colors.primary} />
          </View>

          <Text style={styles.title}>{'Verified Female\nDrivers Only'}</Text>
          <Text style={styles.description}>
            Your peace of mind is our priority. Every driver on SheDrives undergoes a rigorous
            background check and biometrics verification to ensure a safe, women-only environment.
          </Text>

          <View style={styles.featureRow}>
            <FeatureCard
              icon={<Ionicons name="shield-outline" size={20} color={Colors.primary} />}
              title="24/7 SOS Support"
            />
            <FeatureCard
              icon={<Ionicons name="locate-outline" size={20} color={Colors.primary} />}
              title="Live Ride Sharing"
            />
          </View>
        </View>

        <View style={styles.ctaWrap}>
          <PrimaryButton
            label="Next"
            onPress={onCta}
            trailingIcon={<Ionicons name="arrow-forward" size={18} color={Colors.white} />}
          />
        </View>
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
    height: '42%',
  },
  body: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
    justifyContent: 'space-between',
  },
  topContent: {
    gap: Spacing.lg,
  },
  ctaWrap: {
    paddingBottom: Spacing.lg,
  },
  shieldBadge: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -40,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 30,
    lineHeight: 32,
    color: Colors.black,
  },
  description: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: Colors.mutedText,
  },
  featureRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
});
