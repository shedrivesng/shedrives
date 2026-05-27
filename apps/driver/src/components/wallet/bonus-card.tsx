import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

type Props = {
  title: string;
  description: string;
  ridesDone: number;
  ridesTotal: number;
};

export function BonusCard({ title, description, ridesDone, ridesTotal }: Props) {
  const progress = Math.min(1, ridesDone / ridesTotal);

  return (
    <View style={styles.card}>
      <Image
        source={require('@/assets/images/onboarding1.jpg')}
        style={styles.image}
        contentFit="cover"
      />

      <View style={styles.body}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>EXCLUSIVE BONUS</Text>
        </View>

        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>

        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
        </View>
        <Text style={styles.progressLabel}>
          {ridesDone}/{ridesTotal} rides completed
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.lg,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: 180,
  },
  body: {
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: 5,
  },
  badgeText: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    letterSpacing: 0.5,
    color: Colors.white,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 22,
    color: Colors.black,
  },
  description: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: Colors.mutedText,
  },
  progressTrack: {
    height: 8,
    borderRadius: Radius.pill,
    backgroundColor: '#e0d7db',
    marginTop: Spacing.sm,
    overflow: 'hidden',
  },
  progressFill: {
    height: 8,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
  },
  progressLabel: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
    alignSelf: 'flex-end',
  },
});
