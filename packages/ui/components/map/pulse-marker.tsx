import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, StyleSheet } from 'react-native';
import { Marker } from 'react-native-maps';

import { Colors } from '../../constants/theme';
import { PIN_IMAGES } from './pin-images';

type Coord = { latitude: number; longitude: number };

type Props = {
  coordinate: Coord;
  // 'pin' = the rider's own location dot; 'car' = a vehicle marker.
  variant?: 'pin' | 'car';
};

const IS_IOS = Platform.OS === 'ios';

// A map marker for a live location: a soft halo behind a solid dot.
//
// iOS renders the live view, so it gets the real pulse animation. Android
// draws custom markers by snapshotting views into bitmaps — which can't play
// an animation and half-renders on some devices — so there it uses a
// pre-made halo+dot image instead (see pin-images.ts).
export function PulseMarker({ coordinate }: Props) {
  if (IS_IOS) return <PulseMarkerIOS coordinate={coordinate} />;
  return (
    <Marker coordinate={coordinate} anchor={{ x: 0.5, y: 0.5 }} flat image={PIN_IMAGES.pulseDot} />
  );
}

function PulseMarkerIOS({ coordinate }: { coordinate: Coord }) {
  const pulse = useRef(new Animated.Value(0)).current;

  // On the Google provider (release builds) tracksViewChanges re-renders the
  // icon every frame, so keep it on only briefly after the marker moves —
  // same behaviour as before. Expo Go's Apple Maps renders live views and
  // plays the pulse regardless.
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
      <Animated.View style={styles.wrap}>
        <Animated.View style={[styles.halo, { transform: [{ scale }], opacity }]} />
        <Animated.View style={styles.core} />
      </Animated.View>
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
  // The halo the pulse animation scales/fades.
  halo: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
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
