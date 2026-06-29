import { useMemo, useState } from 'react';
import { Image, type ImageSourcePropType } from 'react-native';
import { Marker } from 'react-native-maps';

type Coord = { latitude: number; longitude: number };

type Props = {
  coordinate: Coord;
  // The vehicle image (each app passes its own birdseye asset).
  source: ImageSourcePropType;
  // Marker WIDTH in points. The height is derived from the image's real aspect
  // ratio (see below) so the car keeps its proportions.
  size?: number;
};

// A map marker that renders a top-down vehicle image (the birdseye car) instead
// of a dot. tracksViewChanges stays on only until the image has loaded, then
// turns off so the marker stops re-rendering each frame — the documented
// performance practice for image-backed markers.
export function VehicleMarker({ coordinate, source, size = 48 }: Props) {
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

  return (
    <Marker coordinate={coordinate} anchor={{ x: 0.5, y: 0.5 }} flat tracksViewChanges={!loaded}>
      <Image
        source={source}
        style={{ width, height }}
        resizeMode="contain"
        onLoad={() => setLoaded(true)}
      />
    </Marker>
  );
}
