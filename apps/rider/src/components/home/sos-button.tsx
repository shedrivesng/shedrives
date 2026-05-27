import { useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

type Props = {
  onPress?: () => void;
};

const PILL_WIDTH = 76;
const SYMBOL_WIDTH = 36;
const HOLD_MS = 800;
const COLLAPSE_MS = 350;

export function SosButton({ onPress }: Props) {
  const progress = useRef(new Animated.Value(1)).current;

  useFocusEffect(
    useCallback(() => {
      progress.setValue(1);
      const timer = setTimeout(() => {
        Animated.timing(progress, {
          toValue: 0,
          duration: COLLAPSE_MS,
          easing: Easing.out(Easing.quad),
          useNativeDriver: false,
        }).start();
      }, HOLD_MS);
      return () => clearTimeout(timer);
    }, [progress])
  );

  const width = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [SYMBOL_WIDTH, PILL_WIDTH],
  });

  return (
    <Pressable onPress={onPress} hitSlop={10}>
      <Animated.View style={[styles.pill, { width }]}>
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFillObject, styles.pillBg, { opacity: progress }]}
        />
        <Text style={styles.asterisk}>✱</Text>
        <Animated.Text
          numberOfLines={1}
          style={[styles.label, { opacity: progress }]}>
          SOS
        </Animated.Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.sm,
    // borderWidth: 1,
    // borderColor: Colors.primary,
    borderRadius: Radius.pill,
    gap: 4,
    overflow: 'hidden',
  },
  pillBg: {
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.pill,
  },
  asterisk: {
    fontFamily: Fonts.extraBold,
    fontSize: 22,
    color: Colors.primary,
    lineHeight: 22,
  },
  label: {
    fontFamily: Fonts.bold,
    fontSize: 13,
    color: Colors.primary,
    letterSpacing: 0.5,
  },
});
