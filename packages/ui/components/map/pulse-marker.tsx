import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';
import { Marker } from 'react-native-maps';

import { Colors } from '../../constants/theme';

type Coord = { latitude: number; longitude: number };

type Props = {
  coordinate: Coord;
  // 'pin' = the rider's own location dot; 'car' = a vehicle marker.
  variant?: 'pin' | 'car';
};

const IS_IOS = Platform.OS === 'ios';

// A map marker for a live location: a soft halo behind a solid dot. Re-renders
// smoothly as `coordinate` updates.
//
// Android draws a custom marker by snapshotting its view into a bitmap, which a
// JS transform animation can't play inside — worse, snapshotting a mid-animation
// scaled view makes the rounded halo capture as a hard SQUARE. So we animate the
// pulse only on iOS; on Android the halo is a clean static ring. tracksViewChanges
// is kept on briefly (re-armed whenever the marker moves) so the dot is captured,
// then switched off for performance.
export function PulseMarker({ coordinate }: Props) {
  const pulse = useRef(new Animated.Value(0)).current;

  const [tracks, setTracks] = useState(true);
  useEffect(() => {
    setTracks(true);
    // Multi-pass capture, same idea as StaticMarker: a partly-painted early
    // snapshot (slow phones) is replaced by a retake once painting settled.
    const timers = [
      setTimeout(() => setTracks(false), 800),
      setTimeout(() => setTracks(true), 2000),
      setTimeout(() => setTracks(false), 2250),
    ];
    return () => timers.forEach(clearTimeout);
  }, [coordinate.latitude, coordinate.longitude]);

  useEffect(() => {
    if (!IS_IOS) return;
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
        {IS_IOS ? (
          <Animated.View style={[styles.halo, { transform: [{ scale }], opacity }]} />
        ) : (
          <View style={styles.staticHalo} />
        )}
        <View style={styles.core} />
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
  // iOS: the halo the pulse animation scales/fades.
  halo: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
  },
  // Android: a static soft ring (no transform, so it snapshots as a real circle).
  staticHalo: {
    position: 'absolute',
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,20,147,0.18)',
  },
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
