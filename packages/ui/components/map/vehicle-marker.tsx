import { useEffect, useMemo, useState } from 'react';
import { Image, Platform, StyleSheet, View } from 'react-native';
import { Marker } from 'react-native-maps';

import { Colors } from '../../constants/theme';
import { isValidCoord } from '../../lib/map-geo';

type Coord = { latitude: number; longitude: number };

// Our birdseye car asset is drawn lying on its side, nose pointing RIGHT (east =
// 90°). To make it face an actual compass heading we rotate by (heading - 90).
// If the car ever looks like it's driving backwards, flip this to +90.
const NOSE_OFFSET_DEG = -90;

export type VehicleStatus =
  | 'dot'       // simple circular dot (e.g. before the ride starts)
  | 'car';      // realistic birdseye car image (e.g. when the ride starts)

type Props = {
  coordinate: Coord;
  /**
   * Visual state of the vehicle marker.
   * 'dot' renders a clean circular dot without text/tooltip.
   * 'car' renders the realistic top-down vehicle image.
   * Defaults to 'dot'.
   */
  status?: VehicleStatus;
  /**
   * Marker width in points. The height is derived from the image's aspect ratio.
   * Defaults to 44 for 'dot' and 56 for 'car'.
   */
  size?: number;
  /**
   * Compass bearing (degrees) the car is travelling. Applies to 'car' status.
   */
  heading?: number;
  /**
   * The car image asset to use when status === 'car'.
   */
  carSource?: any;
};

/**
 * A map marker for the vehicle. Depending on the `status`, it renders either
 * a simple circular dot or the top-down realistic car image.
 * No text labels are rendered to avoid Android bitmap-snapshot clipping issues.
 */
export function VehicleMarker({
  coordinate,
  status = 'dot',
  size,
  heading,
  carSource,
}: Props) {
  const [tracks, setTracks] = useState(true);
  
  useEffect(() => {
    const t = setTimeout(() => setTracks(false), 1200);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    setTracks(true);
    const t = setTimeout(() => setTracks(false), 800);
    return () => clearTimeout(t);
  }, [status]);

  const { width, height } = useMemo(() => {
    if (status === 'dot') {
      const s = size ?? 20;
      return { width: s, height: s };
    }
    const s = size ?? 56;
    if (!carSource) return { width: s, height: s };
    const meta = Image.resolveAssetSource(carSource);
    const ratio = meta && meta.width && meta.height ? meta.height / meta.width : (171/256);
    return { width: s, height: Math.round(s * ratio) };
  }, [status, size, carSource]);

  if (!isValidCoord(coordinate)) return null;

  const rotation = ((heading ?? 0) + NOSE_OFFSET_DEG + 360) % 360;

  return (
    <Marker
      coordinate={coordinate}
      anchor={{ x: 0.5, y: 0.5 }}
      flat={status === 'car' ? true : heading != null}
      rotation={status === 'car' ? rotation : (heading ?? 0)}
      tracksViewChanges={tracks}
      zIndex={3}>
      {status === 'car' && carSource ? (
        <Image 
          source={carSource} 
          style={{ width, height, resizeMode: 'contain' }} 
        />
      ) : (
        <View
          style={[
            styles.dot,
            Platform.OS === 'android' ? { elevation: 4 } : {},
          ]}
        />
      )}
    </Marker>
  );
}

const styles = StyleSheet.create({
  dot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.primary,
    borderWidth: 2,
    borderColor: Colors.white,
    // iOS shadow
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
});