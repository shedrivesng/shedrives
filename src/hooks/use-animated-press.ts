import { useRef } from 'react';
import { Animated } from 'react-native';

/**
 * Returns a transform style and press handlers that scale a pressable down
 * slightly on press for tactile feedback. Drop into any Pressable:
 *
 *   const press = useAnimatedPress();
 *   <Animated.View style={press.style}>
 *     <Pressable onPressIn={press.onPressIn} onPressOut={press.onPressOut} ... />
 *   </Animated.View>
 */
export function useAnimatedPress(scaleTo: number = 0.97) {
  const scale = useRef(new Animated.Value(1)).current;

  const onPressIn = () => {
    Animated.spring(scale, {
      toValue: scaleTo,
      useNativeDriver: true,
      speed: 60,
      bounciness: 0,
    }).start();
  };

  const onPressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 30,
      bounciness: 6,
    }).start();
  };

  return {
    style: { transform: [{ scale }] as const },
    onPressIn,
    onPressOut,
  };
}
