import { StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius } from '../../constants/theme';
import { StaticMarker } from './static-marker';

type Coord = { latitude: number; longitude: number };

type Props = {
  coordinate: Coord;
  // The big number in the bubble (e.g. the pickup ETA in minutes).
  minutes: number;
};

// Fixed layout so the anchor can point the DOT (not the marker's bottom edge)
// at the coordinate: the halo is centred on the dot, so the marker extends
// below the point it marks.
const BUBBLE_H = 52;
const STEM_H = 20;
const HALO = 54;
const TOTAL_H = BUBBLE_H + STEM_H + HALO;
// Dot centre sits halfway down the halo.
const ANCHOR_Y = (BUBBLE_H + STEM_H + HALO / 2) / TOTAL_H;

// Bolt-style confirm-order pin: a bubble with the ETA ("9 min"), a stem down to
// the exact pickup point, and a soft halo ring around the base — reads as
// "your car can be HERE in 9 minutes".
export function EtaPin({ coordinate, minutes }: Props) {
  return (
    <StaticMarker coordinate={coordinate} anchor={{ x: 0.5, y: ANCHOR_Y }} redrawKey={minutes}>
      <View style={styles.wrap} collapsable={false}>
        <View style={styles.bubble}>
          <Text style={styles.minutes}>{minutes}</Text>
          <Text style={styles.minLabel}>min</Text>
        </View>
        <View style={styles.stem} />
        <View style={styles.halo}>
          <View style={styles.dot} />
        </View>
      </View>
    </StaticMarker>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    width: HALO + 12,
  },
  bubble: {
    height: BUBBLE_H,
    minWidth: 54,
    paddingHorizontal: 10,
    borderRadius: Radius.lg,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 5,
  },
  minutes: {
    fontFamily: Fonts.extraBold,
    fontSize: 19,
    lineHeight: 22,
    color: Colors.white,
  },
  minLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
    lineHeight: 13,
    color: Colors.white,
    opacity: 0.9,
    marginTop: -2,
  },
  stem: {
    width: 3,
    height: STEM_H,
    backgroundColor: Colors.primary,
  },
  halo: {
    width: HALO,
    height: HALO,
    borderRadius: HALO / 2,
    backgroundColor: 'rgba(255, 20, 147, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.primary,
    borderWidth: 3,
    borderColor: Colors.white,
  },
});
