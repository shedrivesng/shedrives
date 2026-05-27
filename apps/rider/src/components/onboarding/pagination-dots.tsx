import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { Colors, Spacing } from '@shedrives/ui/constants/theme';

const DOT_WIDTH = 6;
const DASH_WIDTH = 28;
const ANIM_DURATION = 280;

type Props = {
  count: number;
  activeIndex: number;
};

export function PaginationDots({ count, activeIndex }: Props) {
  return (
    <View style={styles.row}>
      {Array.from({ length: count }).map((_, i) => (
        <Dot key={i} active={i === activeIndex} />
      ))}
    </View>
  );
}

type DotProps = { active: boolean };

function Dot({ active }: DotProps) {
  const progress = useRef(new Animated.Value(active ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: active ? 1 : 0,
      duration: ANIM_DURATION,
      useNativeDriver: false,
    }).start();
  }, [active, progress]);

  const width = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [DOT_WIDTH, DASH_WIDTH],
  });

  const backgroundColor = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [Colors.inactiveDot, Colors.primary],
  });

  return <Animated.View style={[styles.dot, { width, backgroundColor }]} />;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
});
