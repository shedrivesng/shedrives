import { StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius } from '../../constants/theme';
import { StaticMarker } from './static-marker';

type Coord = { latitude: number; longitude: number };

type Props = {
  coordinate: Coord;
  // 'pickup' = pink pill / ringed dot; 'dropoff' = dark pill / filled dot.
  tone: 'pickup' | 'dropoff';
  // The tooltip text ("Pickup" / "Drop-off").
  label: string;
  // Optional second line under the label (e.g. an ETA like "5 min").
  value?: string | null;
  // Optional tap handler (e.g. "Pickup here / Tap to edit" opens the editor).
  onPress?: () => void;
};

// Bolt-style labelled map pin: a coloured pill (optionally with a second line
// such as an ETA), a tail, and the location dot. The dot sits at the very
// bottom so the marker's anchor (y: 1) points it exactly at the coordinate.
// Wrapped in StaticMarker so it renders reliably on Android (see that file).
export function RoutePin({ coordinate, tone, label, value, onPress }: Props) {
  const isPickup = tone === 'pickup';
  return (
    <StaticMarker
      coordinate={coordinate}
      anchor={{ x: 0.5, y: 1 }}
      onPress={onPress}
      redrawKey={`${tone}|${label}|${value ?? ''}`}>
      <View style={styles.wrap} collapsable={false}>
        <View style={[styles.pill, isPickup ? styles.pillPickup : styles.pillDropoff]}>
          <Text style={styles.label}>{label}</Text>
          {value ? <Text style={styles.value}>{value}</Text> : null}
        </View>
        <View style={[styles.tail, isPickup ? styles.tailPickup : styles.tailDropoff]} />
        <View style={isPickup ? styles.dotPickup : styles.dotDropoff} />
      </View>
    </StaticMarker>
  );
}

const styles = StyleSheet.create({
  wrap: {
    // Explicit width so Android's marker bitmap can never be sized off a
    // too-early text measurement and clip the pill's right edge. Must stay
    // wider than the longest pill ("Pickup here / Tap to edit" ≈ 95pt); the
    // spare space is transparent and the dot stays centred on the coordinate.
    width: 132,
    alignItems: 'center',
  },
  pill: {
    minWidth: 54,
    alignItems: 'center',
    borderRadius: Radius.md,
    paddingHorizontal: 10,
    paddingVertical: 5,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  pillPickup: {
    backgroundColor: Colors.primary,
  },
  pillDropoff: {
    backgroundColor: Colors.black,
  },
  label: {
    fontFamily: Fonts.semiBold,
    fontSize: 10,
    color: Colors.white,
    opacity: 0.85,
  },
  value: {
    fontFamily: Fonts.extraBold,
    fontSize: 13,
    color: Colors.white,
    marginTop: -1,
  },
  tail: {
    width: 0,
    height: 0,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderTopWidth: 6,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  tailPickup: {
    borderTopColor: Colors.primary,
  },
  tailDropoff: {
    borderTopColor: Colors.black,
  },
  dotPickup: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginTop: 1,
    backgroundColor: Colors.white,
    borderWidth: 3,
    borderColor: Colors.primary,
  },
  dotDropoff: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginTop: 1,
    backgroundColor: Colors.primary,
    borderWidth: 3,
    borderColor: Colors.white,
  },
});
