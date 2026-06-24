import { useState } from 'react';
import { Image, type ImageSourcePropType, StyleSheet } from 'react-native';
import { Marker } from 'react-native-maps';

type Coord = { latitude: number; longitude: number };

type Props = {
  coordinate: Coord;
  // The vehicle image (each app passes its own birdseye asset).
  source: ImageSourcePropType;
  size?: number;
};

// A map marker that renders a top-down vehicle image (the birdseye car) instead
// of a dot. tracksViewChanges stays on only until the image has loaded, then
// turns off so the marker stops re-rendering each frame — the documented
// performance practice for image-backed markers.
export function VehicleMarker({ coordinate, source, size = 48 }: Props) {
  const [loaded, setLoaded] = useState(false);

  return (
    <Marker coordinate={coordinate} anchor={{ x: 0.5, y: 0.5 }} flat tracksViewChanges={!loaded}>
      <Image
        source={source}
        style={[styles.image, { width: size, height: size }]}
        resizeMode="contain"
        onLoad={() => setLoaded(true)}
      />
    </Marker>
  );
}

const styles = StyleSheet.create({
  image: {
    // Keeps the PNG crisp; sizing comes from the `size` prop.
  },
});
