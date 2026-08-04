import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Marker } from 'react-native-maps';

import { Colors } from '../../constants/theme';
import { isValidCoord } from '../../lib/map-geo';

type Coord = { latitude: number; longitude: number };

type Props = {
  coordinate: Coord;
  // We keep these props in the type signature so call sites don't break,
  // but we ignore them and just render the pink dot.
  status?: string;
  size?: number;
  heading?: number;
  carSource?: any;
};

/**
 * A map marker for the vehicle. 
 * Per user request, this renders a clean circular pink dot at all times
 * to avoid rendering issues with complex images on Android.
 */
export function VehicleMarker({
  coordinate,
}: Props) {
  const [tracks, setTracks] = useState(true);
  
  useEffect(() => {
    const t = setTimeout(() => setTracks(false), 1200);
    return () => clearTimeout(t);
  }, []);

  if (!isValidCoord(coordinate)) return null;

  return (
    <Marker
      coordinate={coordinate}
      anchor={{ x: 0.5, y: 0.5 }}
      tracksViewChanges={tracks}
      zIndex={3}>
      <View
        style={[
          styles.dot,
          Platform.OS === 'android' ? { elevation: 4 } : {},
        ]}
      />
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