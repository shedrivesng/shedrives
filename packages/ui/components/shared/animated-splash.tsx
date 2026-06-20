import MaskedView from '@react-native-masked-view/masked-view';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import {
  Dimensions,
  StyleSheet,
  View,
  type ImageSourcePropType,
} from 'react-native';
import Reanimated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Mask, Rect } from 'react-native-svg';

import { Colors } from '../../constants/theme';

// Expo Go runs a generic prebuilt binary: it shows its own OS splash and can't
// apply our native splash config, so the seamless reveal is meaningless there —
// and the reanimated/SVG-mask reveal isn't worth fighting the Go runtime over.
// Detect it and use a no-op fast path so functionality testing isn't blocked by
// the splash. Real dev/EAS builds automatically get the full reveal — no revert.
const isExpoGo =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

const { width, height } = Dimensions.get('window');
// The hole opens from the centre, so it has to reach the farthest corner — half
// the screen diagonal — for full coverage. Extra headroom keeps the edges clean
// on big tablets and after rotation.
const MAX_RADIUS = (Math.sqrt(width * width + height * height) / 2) * 1.2;

// Phase durations (ms). Logo eases in, holds, then fully clears the screen
// before the reveal circle starts growing.
const LOGO_IN = 280;
const LOGO_HOLD = 420;
const LOGO_OUT = 260;
const REVEAL = 750;
// Navigate to the real destination during the hold, so it's mounted and ready
// behind the brand overlay before the hole opens onto it.
const READY_AT = LOGO_IN + LOGO_HOLD * 0.4;

const AnimatedCircle = Reanimated.createAnimatedComponent(Circle);

type Props = {
  logo: ImageSourcePropType;
  // Fired once the destination should be prepared (e.g. session check +
  // navigation). The screen mounts behind the overlay while the logo still shows.
  onReady?: () => void;
  // Fired when the reveal finishes and the overlay can be removed.
  onFinish: () => void;
  // The brand colour the screen opens on / the circle reveals through.
  backgroundColor?: string;
};

// Launch overlay: opens on the brand colour with the logo, the logo clears, then
// a circular hole grows through the brand colour to reveal the live app mounted
// underneath. Render this on top of the app's navigator (not as its own route).
function FullSplash({
  logo,
  onReady,
  onFinish,
  backgroundColor = Colors.primary,
}: Props) {
  const radius = useSharedValue(0);
  const logoOpacity = useSharedValue(0);
  const logoScale = useSharedValue(0.9);

  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  // Hand off from the OS splash to this overlay only once our first frame is
  // laid out. The native splash and this frame share the same logo + brand
  // colour, so swapping them is seamless — no white flash, no jump.
  const handedOff = useRef(false);
  const handOff = () => {
    if (handedOff.current) return;
    handedOff.current = true;
    SplashScreen.hideAsync().catch(() => {});
  };

  useEffect(() => {
    const fireReady = () => onReadyRef.current?.();
    const fireFinish = () => onFinishRef.current();

    // Logo: ease in, hold, ease out.
    logoScale.value = withTiming(1, {
      duration: LOGO_IN,
      easing: Easing.bezier(0.34, 1.2, 0.64, 1),
    });
    logoOpacity.value = withSequence(
      withTiming(1, { duration: LOGO_IN, easing: Easing.out(Easing.quad) }),
      withDelay(
        LOGO_HOLD,
        withTiming(0, { duration: LOGO_OUT, easing: Easing.in(Easing.quad) }),
      ),
    );

    // Reveal: grow the hole once the logo has cleared.
    radius.value = withDelay(
      LOGO_IN + LOGO_HOLD + LOGO_OUT,
      withTiming(MAX_RADIUS, {
        duration: REVEAL,
        easing: Easing.bezier(0.45, 0, 0.2, 1),
      }),
    );

    // Hand back control on the JS thread with timers rather than a worklet
    // completion callback — this keeps the splash independent of the
    // react-native-worklets API version, so it behaves the same in every runtime.
    const readyTimer = setTimeout(fireReady, READY_AT);
    const finishTimer = setTimeout(
      fireFinish,
      LOGO_IN + LOGO_HOLD + LOGO_OUT + REVEAL,
    );
    return () => {
      clearTimeout(readyTimer);
      clearTimeout(finishTimer);
    };
  }, [logoOpacity, logoScale, radius]);

  const circleProps = useAnimatedProps(() => ({ r: radius.value }));
  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  return (
    // Transparent container so wherever the brand colour is masked away, the
    // live app behind the overlay shows through. It still captures touches so the
    // user can't tap the half-revealed app before the splash clears.
    <View style={styles.root} onLayout={handOff}>
      <StatusBar style="light" />

      <MaskedView
        style={StyleSheet.absoluteFill}
        maskElement={
          <Svg width={width} height={height}>
            <Defs>
              <Mask id="reveal">
                {/* White = keep the brand colour; the black circle punches a
                    growing transparent hole that reveals the app beneath. */}
                <Rect width={width} height={height} fill="white" />
                <AnimatedCircle
                  cx={width / 2}
                  cy={height / 2}
                  r={0}
                  fill="black"
                  animatedProps={circleProps}
                />
              </Mask>
            </Defs>
            <Rect
              width={width}
              height={height}
              fill="white"
              mask="url(#reveal)"
            />
          </Svg>
        }
      >
        <View style={[StyleSheet.absoluteFill, { backgroundColor }]} />
      </MaskedView>

      <Reanimated.View style={[styles.logoContainer, logoStyle]}>
        <Image source={logo} style={styles.logo} contentFit="contain" />
      </Reanimated.View>
    </View>
  );
}

// Expo Go fast path: no native splash, no reveal — just prepare the destination
// and hand off immediately so the live app shows for functionality testing.
function ExpoGoSplash({
  onReady,
  onFinish,
  backgroundColor = Colors.primary,
}: Props) {
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    // Expo Go holds the native splash because _layout called
    // preventAutoHideAsync(); FullSplash's onLayout handoff is skipped on this
    // path, so we must dismiss it ourselves or the app stays hidden underneath.
    SplashScreen.hideAsync().catch(() => {});
    onReady?.();
    onFinish();
  }, [onReady, onFinish]);
  return <View style={{ flex: 1, backgroundColor }} />;
}

// Public entry: pick the splash that fits the runtime. Expo Go gets the no-op
// fast path; real dev/EAS builds get the full animated reveal.
export function AnimatedSplash(props: Props) {
  return isExpoGo ? <ExpoGoSplash {...props} /> : <FullSplash {...props} />;
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 200,
    height: 200,
  },
});
