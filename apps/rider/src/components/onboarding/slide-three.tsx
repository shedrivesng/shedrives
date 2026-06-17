import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FeatureCard } from '@shedrives/ui/components/ui/feature-card';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

const HEADER_CONTENT_HEIGHT = 56;

type Props = {
  onCta: () => void;
};

export function SlideThree({ onCta }: Props) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const topPadding = insets.top + HEADER_CONTENT_HEIGHT + Spacing.lg;

  return (
    <View style={[styles.slide, { width }]}>
      {/* ScrollView (not a plain View) so the content + CTA stay reachable on
          shorter devices where the image + feature cards overflow; flexGrow keeps
          the pinned-to-bottom CTA look on tall screens. */}
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.body, { paddingTop: topPadding }]}
        showsVerticalScrollIndicator={false}
        bounces={false}>
        <View style={styles.topContent}>
          <Text style={styles.title}>Join the Movement</Text>
          <Text style={styles.description}>
            Beyond rides, we&apos;re a global community of women empowering one another through
            safe movement and shared experiences.
          </Text>

          <View style={styles.communityImageWrap}>
            <Image
              source={require('@/assets/images/onboarding3.jpg')}
              style={styles.communityImage}
              contentFit="cover"
            />
            <View style={styles.membersPill}>
              <Ionicons name="people" size={14} color={Colors.primary} />
              <Text style={styles.membersText}>500k+ Members</Text>
            </View>
          </View>

          <View style={styles.featureStack}>
            <FeatureCard
              layout="row"
              icon={<MaterialCommunityIcons name="party-popper" size={20} color={Colors.primary} />}
              title="Exclusive Events"
              subtitle="Access to women-only networking and wellness meetups."
            />
            <FeatureCard
              layout="row"
              icon={<Ionicons name="ribbon-outline" size={20} color={Colors.darkGray} />}
              title="Loyalty Rewards"
              subtitle="Earn points for every safe mile you travel with us."
            />
          </View>
        </View>

        <View style={styles.ctaWrap}>
          <PrimaryButton
            label="Get Started"
            onPress={onCta}
            trailingIcon={<Ionicons name="arrow-forward" size={18} color={Colors.white} />}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  slide: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  flex: {
    flex: 1,
  },
  body: {
    flexGrow: 1,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.lg,
    justifyContent: 'space-between',
  },
  topContent: {
    gap: Spacing.lg,
  },
  ctaWrap: {
    paddingBottom: Spacing.lg,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 30,
    lineHeight: 34,
    color: Colors.black,
  },
  description: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: Colors.mutedText,
  },
  communityImageWrap: {
    position: 'relative',
  },
  communityImage: {
    height: 250,
    borderRadius: Radius.lg,
  },
  membersPill: {
    position: 'absolute',
    left: Spacing.md,
    bottom: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 3,
  },
  membersText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.primary,
  },
  featureStack: {
    gap: Spacing.md,
  },
});
