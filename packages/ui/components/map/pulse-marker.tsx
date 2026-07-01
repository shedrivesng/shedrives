import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { Marker } from 'react-native-maps';

import { Colors } from '../../constants/theme';

type Coord = { latitude: number; longitude: number };

type Props = {
  coordinate: Coord;
  // 'pin' = the rider's own location dot; 'car' = a vehicle marker.
  variant?: 'pin' | 'car';
};

// A map marker with a softly pulsing halo. Used for the rider's live location
// and for a moving car. Re-renders smoothly as `coordinate` updates.
export function PulseMarker({ coordinate, variant = 'pin' }: Props) {
  const pulse = useRef(new Animated.Value(0)).current;

  // Android renders a custom marker by snapshotting its view to a bitmap. With
  // tracksViewChanges=false from the first render it captures an EMPTY view and
  // the dot never appears. Keep tracking on briefly (re-armed whenever the marker
  // moves) so the rendered dot is captured, then switch it off for performance.
  const [tracks, setTracks] = useState(true);
  useEffect(() => {
    setTracks(true);
    const t = setTimeout(() => setTracks(false), 800);
    return () => clearTimeout(t);
  }, [coordinate.latitude, coordinate.longitude]);

  useEffect(() => {
    const anim = Animated.loop(
      Animated.timing(pulse, { toValue: 1, duration: 1800, useNativeDriver: true }),
    );
    anim.start();
    return () => anim.stop();
  }, [pulse]);

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.5, 2.6] });
  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0] });

  return (
    <Marker coordinate={coordinate} anchor={{ x: 0.5, y: 0.5 }} flat tracksViewChanges={tracks}>
      <View style={styles.wrap}>
        <Animated.View style={[styles.halo, { transform: [{ scale }], opacity }]} />
        <View style={[styles.core]}>
          {/* <Ionicons name={variant === "car" ? "car-sport" : "location"} size={26} color={Colors.white} /> */}
        </View>
      </View>
    </Marker>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  halo: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
  },
  // core: {
  //   width: 30,
  //   height: 30,
  //   borderRadius: 15,
  //   backgroundColor: Colors.primary,
  //   borderWidth: 2,
  //   borderColor: Colors.white,
  // },
  core: {
    width: 20,
    height: 20,
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    borderWidth: 2,
    borderColor: Colors.white,
  },
});
