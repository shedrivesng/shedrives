import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  type ImageSourcePropType,
  Dimensions,
} from 'react-native';

import { Colors } from '../../constants/theme';

const { width, height } = Dimensions.get('window');

type Props = {
  logo: ImageSourcePropType;
  // Called once the zoom-out finishes — navigate onward from here.
  onFinish: () => void;
  backgroundColor?: string;
  // How long the logo holds still before it zooms into the app (ms).
  holdMs?: number;
};

// Natural, organic splash animation — smooth fade-in, subtle breathing,
// then a clean exit that feels like the app opens from the logo.
export function AnimatedSplash({
  logo,
  onFinish,
  backgroundColor = Colors.primary,
  holdMs = 700,
}: Props) {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.85)).current;
  const translateY = useRef(new Animated.Value(30)).current;

  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    const animation = Animated.sequence([
      // Gentle reveal — logo fades in and settles into place
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 500,
          easing: Easing.bezier(0.2, 0.9, 0.4, 1.1),
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 1,
          duration: 600,
          easing: Easing.bezier(0.34, 1.2, 0.64, 1),
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 550,
          easing: Easing.bezier(0.2, 0.9, 0.4, 1),
          useNativeDriver: true,
        }),
      ]),

      // Hold — logo rests peacefully
      Animated.delay(holdMs),

      // Subtle "breath" in — slight scale and position anticipation
      Animated.parallel([
        Animated.timing(scale, {
          toValue: 0.96,
          duration: 280,
          easing: Easing.bezier(0.4, 0, 0.2, 1),
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: -8,
          duration: 280,
          easing: Easing.bezier(0.4, 0, 0.2, 1),
          useNativeDriver: true,
        }),
      ]),

      // Clean exit — logo gently moves up and fades out
      Animated.parallel([
        Animated.timing(scale, {
          toValue: 1.15,
          duration: 480,
          easing: Easing.bezier(0.4, 0, 0.6, 1),
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: -height * 0.15,
          duration: 480,
          easing: Easing.bezier(0.4, 0, 0.6, 1),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 450,
          delay: 80,
          easing: Easing.bezier(0.4, 0, 0.6, 1),
          useNativeDriver: true,
        }),
      ]),
    ]);

    animation.start(({ finished }) => {
      if (finished) onFinishRef.current();
    });

    return () => animation.stop();
  }, [opacity, scale, translateY, holdMs]);

  return (
    <Animated.View style={[styles.root, { backgroundColor }]}>
      <StatusBar style="light" />
      <Animated.View
        style={[
          styles.logoContainer,
          {
            opacity,
            transform: [{ scale }, { translateY }],
          },
        ]}
      >
        <Image source={logo} style={styles.logo} contentFit="contain" />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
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