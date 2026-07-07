import { Marker } from 'react-native-maps';

import { PIN_IMAGES } from './pin-images';

type Coord = { latitude: number; longitude: number };

export type RoutePinVariant = 'pickup' | 'dropoff' | 'pickupHere' | 'pickupEdit';

type Props = {
  coordinate: Coord;
  // Which pre-rendered pin to show: 'pickup' / 'dropoff' pills, 'pickupHere'
  // ("Pickup here"), or 'pickupEdit' ("Pickup here / Tap to edit").
  variant: RoutePinVariant;
  // Optional tap handler (the 'pickupEdit' pin opens the pickup editor).
  onPress?: () => void;
};

// Bolt-style labelled map pin: a coloured pill, a tail, and the location dot.
// Rendered from a pre-made bitmap (see pin-images.ts for why) with the dot at
// the very bottom, so anchor y:1 points it exactly at the coordinate.
export function RoutePin({ coordinate, variant, onPress }: Props) {
  return (
    <Marker
      coordinate={coordinate}
      anchor={{ x: 0.5, y: 1 }}
      image={PIN_IMAGES[variant]}
      onPress={onPress}
    />
  );
}
