import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { Colors } from '../../constants/theme';

type Props = {
  // Height of the bar. Defaults to a slim 6pt track.
  height?: number;
  // When true the sweep stops and the bar fills solid — the "driver found"
  // completion beat before the ride sheet takes over.
  fill?: boolean;
};

// An indeterminate progress bar: a coloured segment that sweeps across a track
// on a loop. Reads as active "we're working on it" motion — a friendlier signal
// than a spinner while we look for a driver. Purely animated (no real progress),
// runs on the native driver so it stays smooth.
export function SearchingBar({ height = 6, fill = false }: Props) {
  const [trackW, setTrackW] = useState(0);
  const x = useRef(new Animated.Value(0)).current;

  // The moving segment is ~40% of the track width.
  const segW = Math.max(40, Math.round(trackW * 0.4));

  useEffect(() => {
    if (trackW === 0 || fill) return;
    x.setValue(0);
    const anim = Animated.loop(
      Animated.timing(x, {
        toValue: 1,
        duration: 1150,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }),
    );
    anim.start();
    return () => anim.stop();
  }, [trackW, x, fill]);

  const translateX = x.interpolate({
    inputRange: [0, 1],
    // Start just off the left edge, exit just past the right edge.
    outputRange: [-segW, trackW],
  });

  const onLayout = (e: LayoutChangeEvent) => setTrackW(e.nativeEvent.layout.width);

  return (
    <View
      onLayout={onLayout}
      style={[styles.track, { height, borderRadius: height / 2 }]}>
      {trackW > 0 && fill ? (
        <View style={[styles.segment, { width: trackW, borderRadius: height / 2 }]} />
      ) : trackW > 0 ? (
        <Animated.View
          style={[
            styles.segment,
            { width: segW, borderRadius: height / 2, transform: [{ translateX }] },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    backgroundColor: Colors.pillBackground,
    overflow: 'hidden',
  },
  segment: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    backgroundColor: Colors.primary,
  },
});
