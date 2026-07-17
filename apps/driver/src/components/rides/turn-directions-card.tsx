import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

import type { TurnStep } from '@/lib/location';

type MaterialIconName = React.ComponentProps<typeof MaterialIcons>['name'];

/**
 * Map a Google Directions `maneuver` to a Material Icons turn arrow. Falls back
 * to a "straight" arrow for depart/continue (empty maneuver) and anything we
 * don't recognise, so the card always shows a sensible glyph.
 */
export function maneuverIcon(maneuver: string): MaterialIconName {
  const m = maneuver;
  if (!m || m === 'straight') return 'straight';
  if (m.includes('uturn')) return m.includes('left') ? 'u-turn-left' : 'u-turn-right';
  if (m.includes('roundabout')) return 'rotate-right';
  if (m.includes('merge')) return 'merge';
  if (m.includes('fork')) return m.includes('left') ? 'fork-left' : 'fork-right';
  if (m.includes('ramp')) return m.includes('left') ? 'ramp-left' : 'ramp-right';
  if (m.includes('slight-left')) return 'turn-slight-left';
  if (m.includes('slight-right')) return 'turn-slight-right';
  if (m.includes('sharp-left')) return 'turn-sharp-left';
  if (m.includes('sharp-right')) return 'turn-sharp-right';
  if (m.includes('left')) return 'turn-left';
  if (m.includes('right')) return 'turn-right';
  return 'straight';
}

type Props = {
  // The next maneuver ahead of the driver. Null while directions load or if the
  // Directions lookup failed — we still show the destination line.
  step: TurnStep | null;
  // The end of this leg, e.g. "Near 3 Aggrey Rd" (pickup) / the drop-off address.
  destinationLabel: string;
  // Open the full step-by-step list.
  onPress: () => void;
};

/**
 * The black turn-by-turn card pinned to the top of the go-to-pickup and trip
 * screens (Uber-style). Shows the next maneuver arrow + distance + instruction,
 * with the leg destination underneath. Tapping it opens the full directions list.
 */
export function TurnDirectionsCard({ step, destinationLabel, onPress }: Props) {
  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      onPress={onPress}>
      <View style={styles.mainRow}>
        <View style={styles.maneuver}>
          <MaterialIcons
            name={step ? maneuverIcon(step.maneuver) : 'straight'}
            size={30}
            color={Colors.white}
          />
          {step?.distanceText ? (
            <Text style={styles.distance}>{step.distanceText}</Text>
          ) : null}
        </View>
        <Text style={styles.instruction} numberOfLines={2}>
          {step?.instruction || 'Head to your destination'}
        </Text>
      </View>

      <View style={styles.divider} />

      <View style={styles.destRow}>
        <Ionicons name="location-outline" size={16} color="rgba(255,255,255,0.7)" />
        <Text style={styles.destText} numberOfLines={1}>
          {destinationLabel}
        </Text>
        <Ionicons name="chevron-down" size={16} color="rgba(255,255,255,0.7)" />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#111',
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  cardPressed: {
    opacity: 0.92,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  maneuver: {
    alignItems: 'center',
    minWidth: 56,
  },
  distance: {
    fontFamily: Fonts.bold,
    fontSize: 13,
    color: Colors.white,
    marginTop: 2,
  },
  instruction: {
    flex: 1,
    fontFamily: Fonts.bold,
    fontSize: 17,
    lineHeight: 22,
    color: Colors.white,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.12)',
    marginVertical: Spacing.sm,
  },
  destRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  destText: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: 'rgba(255,255,255,0.85)',
  },
});
