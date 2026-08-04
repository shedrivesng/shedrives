import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Marker } from 'react-native-maps';

import { Colors } from '../../constants/theme';

type Coord = { latitude: number; longitude: number };

export type RoutePinVariant = 'pickup' | 'dropoff' | 'pickupHere' | 'pickupEdit';

type Props = {
  coordinate: Coord;
  variant: RoutePinVariant;
  onPress?: () => void;
};

// Replaces the image-based pins with a clean, view-based circle dot that looks
// like the core of the PulseMarker. The same tracksViewChanges trick ensures
// Android snapshots it correctly without cropping or partial-render bugs.
export function RoutePin({ coordinate, variant, onPress }: Props) {
  const [tracks, setTracks] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setTracks(false), 1200);
    return () => clearTimeout(t);
  }, []);

  const isDropoff = variant === 'dropoff';
  const color = isDropoff ? Colors.primaryDark : Colors.primary;

  return (
    <Marker
      coordinate={coordinate}
      anchor={{ x: 0.5, y: 0.5 }}
      tracksViewChanges={tracks}
      onPress={onPress}
      zIndex={2}>
      <View
        style={[
          styles.core,
          { backgroundColor: color },
          Platform.OS === 'android' ? { elevation: 4 } : {},
        ]}
      />
    </Marker>
  );
}

const styles = StyleSheet.create({
  core: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.white,
    // iOS shadow
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
});
