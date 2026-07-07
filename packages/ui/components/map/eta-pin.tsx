import { Marker } from 'react-native-maps';

import { ETA_BUBBLES } from './pin-images';
import { RoutePin } from './route-pin';

type Coord = { latitude: number; longitude: number };

type Props = {
  coordinate: Coord;
  // The big number in the bubble (the pickup ETA in minutes).
  minutes: number;
};

// Must match the generator's geometry (scripts/generate-map-pins.js): the
// bitmap is bubble(52) + stem(20) + halo(54) tall and the dot centre sits
// halfway down the halo — the anchor points the DOT at the coordinate, not
// the bitmap's bottom edge.
const ANCHOR_Y = (52 + 20 + 54 / 2) / (52 + 20 + 54);

// Bolt-style confirm-order pin: a bubble with the ETA ("9 min"), a stem down
// to the exact pickup point, and a soft halo ring around the base. Rendered
// from pre-made bitmaps (one per minute value — see pin-images.ts for why);
// out-of-range minutes fall back to the plain "Pickup here" pin.
export function EtaPin({ coordinate, minutes }: Props) {
  const image = ETA_BUBBLES[minutes];
  if (!image) return <RoutePin coordinate={coordinate} variant="pickupHere" />;
  return <Marker coordinate={coordinate} anchor={{ x: 0.5, y: ANCHOR_Y }} image={image} />;
}
