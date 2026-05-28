import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

type Props = {
  location: string;
};

export function LocationCard({ location }: Props) {
  return (
    <View style={styles.card}>
      {/* Faux-map placeholder (no native map in Expo Go) */}
      <View style={styles.map}>
        <View style={[styles.road, styles.roadH]} />
        <View style={[styles.road, styles.roadV]} />
        <View style={[styles.road, styles.roadDiagonal]} />
        <View style={styles.park} />
        <View style={styles.water} />
        <View style={styles.pin}>
          <Ionicons name="location" size={30} color={Colors.primary} />
        </View>
      </View>

      <View style={styles.locationPill}>
        <Text style={styles.pillLabel}>Current Location</Text>
        <Text style={styles.pillValue}>{location}</Text>
      </View>

      <View style={styles.verifiedBadge}>
        <Ionicons name="shield-checkmark" size={15} color={Colors.white} />
        <Text style={styles.verifiedText}>Verified Driver</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    height: 190,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    backgroundColor: '#e3e9ee',
  },
  map: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  road: {
    position: 'absolute',
    backgroundColor: '#f6f8fa',
  },
  roadH: {
    height: 18,
    width: '160%',
    top: '38%',
    transform: [{ rotate: '-8deg' }],
  },
  roadV: {
    width: 16,
    height: '160%',
    left: '58%',
    transform: [{ rotate: '6deg' }],
  },
  roadDiagonal: {
    height: 12,
    width: '160%',
    top: '72%',
    transform: [{ rotate: '12deg' }],
  },
  park: {
    position: 'absolute',
    width: 70,
    height: 54,
    left: '8%',
    top: '52%',
    borderRadius: 10,
    backgroundColor: '#cfe3cf',
  },
  water: {
    position: 'absolute',
    width: 60,
    height: '140%',
    right: '6%',
    top: '-10%',
    borderRadius: 12,
    backgroundColor: '#c4dbed',
    transform: [{ rotate: '18deg' }],
  },
  pin: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 3,
  },
  locationPill: {
    position: 'absolute',
    top: Spacing.md,
    left: Spacing.md,
    maxWidth: '62%',
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: 2,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 3,
  },
  pillLabel: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
  },
  pillValue: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.black,
  },
  verifiedBadge: {
    position: 'absolute',
    right: Spacing.md,
    bottom: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  verifiedText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.white,
  },
});
