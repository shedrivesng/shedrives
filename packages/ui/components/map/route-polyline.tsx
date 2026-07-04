import { Polyline } from 'react-native-maps';

import { Colors } from '../../constants/theme';
import { sanitizeCoords } from '../../lib/map-geo';

type Coord = { latitude: number; longitude: number };

type Props = {
  coordinates: Coord[];
  // Width of the coloured line. The casing underneath is a few points wider.
  width?: number;
  color?: string;
  casingColor?: string;
};

// A polished route line: a soft, slightly-wider "casing" drawn underneath a
// coloured line, both with rounded caps/joins. The casing lifts the route off
// the map so it reads as one smooth ribbon (the Google/Bolt look) instead of a
// thin, hard-edged stroke. Render it as a child of a MapView.
export function RoutePolyline({
  coordinates,
  width = 6,
  color = Colors.primary,
  casingColor = 'rgba(255,255,255,0.95)',
}: Props) {
  // Drop any NaN/null/(0,0) points before they reach the native map — a single
  // bad coordinate in the array crashes react-native-maps on Android.
  const pts = sanitizeCoords(coordinates);
  if (pts.length < 2) return null;
  return (
    <>
      <Polyline
        coordinates={pts}
        strokeColor={casingColor}
        strokeWidth={width + 4}
        lineCap="round"
        lineJoin="round"
        zIndex={1}
      />
      <Polyline
        coordinates={pts}
        strokeColor={color}
        strokeWidth={width}
        lineCap="round"
        lineJoin="round"
        zIndex={2}
      />
    </>
  );
}
