import { useMemo, useState } from 'react';
import { Image, type ImageSourcePropType } from 'react-native';
import { Marker } from 'react-native-maps';

import { isValidCoord } from '../../lib/map-geo';

type Coord = { latitude: number; longitude: number };

// Our birdseye car asset is drawn lying on its side, nose pointing RIGHT (east =
// 90°). To make it face an actual compass heading we rotate by (heading - 90).
// If the car ever looks like it's driving backwards, flip this to +90.
const NOSE_OFFSET_DEG = -90;

type Props = {
  coordinate: Coord;
  // The vehicle image (each app passes its own birdseye asset).
  source: ImageSourcePropType;
  // Marker WIDTH in points. The height is derived from the image's real aspect
  // ratio (see below) so the car keeps its proportions.
  size?: number;
  // Compass bearing (degrees) the car is travelling, so a top-down car points
  // the way it's actually going instead of always facing north. Requires `flat`
  // (set below) so the rotation is applied in map space, not screen space.
  heading?: number;
};

// A map marker that renders a top-down vehicle image (the birdseye car) instead
// of a dot. tracksViewChanges stays on only until the image has loaded, then
// turns off so the marker stops re-rendering each frame — the documented
// performance practice for image-backed markers.
export function VehicleMarker({ coordinate, source, size = 56, heading }: Props) {
  const [loaded, setLoaded] = useState(false);

  // Size the marker to the asset's true aspect ratio. The birdseye cars are
  // landscape (~512x341), so forcing them into a SQUARE box with
  // resizeMode="contain" makes Android clip the image when it snapshots the
  // marker to a bitmap (the letterboxing is ignored, so the car looks cropped).
  // Matching the box to the image's ratio means the marker bounds == the image.
  const { width, height } = useMemo(() => {
    const meta = Image.resolveAssetSource(source);
    const ratio = meta && meta.width && meta.height ? meta.height / meta.width : 1;
    return { width: size, height: Math.round(size * ratio) };
  }, [source, size]);

  // Never hand a NaN/(0,0) coordinate to the native marker — it crashes the map.
  // (After the hooks above so hook order stays stable across renders.)
  if (!isValidCoord(coordinate)) return null;

  const rotation = ((heading ?? 0) + NOSE_OFFSET_DEG + 360) % 360;

  return (
    <Marker
      coordinate={coordinate}
      anchor={{ x: 0.5, y: 0.5 }}
      flat
      rotation={rotation}
      tracksViewChanges={!loaded}>
      <Image
        source={source}
        style={{ width, height }}
        resizeMode="contain"
        onLoad={() => setLoaded(true)}
      />
    </Marker>
  );
}
