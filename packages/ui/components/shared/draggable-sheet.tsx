import { useMemo, useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { Colors, Radius, Spacing } from '../../constants/theme';

type Props = {
  children: React.ReactNode;
  // Two ways to define the stops:
  //  - collapsedHeight / expandedHeight: a simple two-stop sheet (home screens).
  //  - snapPoints: an explicit list of heights for 3+ stops (the ride sheet).
  collapsedHeight?: number;
  expandedHeight?: number;
  snapPoints?: number[];
  // Which stop to rest at on first mount (index into the sorted stops).
  initialSnapIndex?: number;
  // Always-visible content directly under the handle. It's part of the drag
  // area, so the user can grab the visible card — not just the thin handle —
  // which is what makes the sheet actually feel draggable.
  header?: React.ReactNode;
  // Optional slot rendered just above the sheet; it tracks the sheet's animated
  // top edge so it slides up/down as the sheet opens/closes.
  aboveContent?: React.ReactNode;
  aboveOffset?: number;
};

export function DraggableSheet({
  children,
  collapsedHeight,
  expandedHeight,
  snapPoints,
  initialSnapIndex = 0,
  header,
  aboveContent,
  aboveOffset = 12,
}: Props) {
  // Resolve the stops: explicit snapPoints win; otherwise the collapsed/expanded
  // pair (falling back to sensible defaults so the component never breaks).
  const points = useMemo(() => {
    const pts =
      snapPoints && snapPoints.length > 0
        ? snapPoints
        : [collapsedHeight ?? 200, expandedHeight ?? 350];
    return [...pts].sort((a, b) => a - b);
  }, [snapPoints, collapsedHeight, expandedHeight]);

  const minHeight = points[0];
  const maxHeight = points[points.length - 1];
  const startHeight = points[Math.min(initialSnapIndex, points.length - 1)];

  const heightAnim = useRef(new Animated.Value(startHeight)).current;
  // Mirror the animated value so the pan responder can read the live height
  // synchronously when a drag begins.
  const currentHeight = useRef(startHeight);
  const [atTop, setAtTop] = useState(startHeight === maxHeight);

  const animateTo = (target: number) => {
    currentHeight.current = target;
    setAtTop(target === maxHeight);
    Animated.spring(heightAnim, {
      toValue: target,
      useNativeDriver: false,
      bounciness: 4,
      speed: 14,
    }).start();
  };

  // Tapping the handle toggles between the lowest and highest stop.
  const togglePress = () => animateTo(atTop ? minHeight : maxHeight);

  // Nearest stop to a released height (simple snap; good enough without velocity).
  const nearestPoint = (height: number) =>
    points.reduce((best, p) =>
      Math.abs(p - height) < Math.abs(best - height) ? p : best,
    );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dy) > 4,
        onPanResponderGrant: () => {
          heightAnim.stopAnimation((value) => {
            currentHeight.current = value;
          });
        },
        onPanResponderMove: (_, gesture) => {
          const next = Math.max(
            minHeight,
            Math.min(maxHeight, currentHeight.current - gesture.dy),
          );
          heightAnim.setValue(next);
        },
        onPanResponderRelease: (_, gesture) => {
          const released = currentHeight.current - gesture.dy;
          animateTo(nearestPoint(released));
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [minHeight, maxHeight, points],
  );

  return (
    <>
      {aboveContent ? (
        <Animated.View
          pointerEvents="box-none"
          style={[
            styles.aboveContent,
            { bottom: Animated.add(heightAnim, new Animated.Value(aboveOffset)) },
          ]}>
          {aboveContent}
        </Animated.View>
      ) : null}

      <Animated.View style={[styles.sheet, { height: heightAnim }]}>
        <View {...panResponder.panHandlers}>
          <Pressable onPress={togglePress} style={styles.dragArea} hitSlop={8}>
            <View style={styles.handle} />
          </Pressable>
          {header ? <View style={styles.header}>{header}</View> : null}
        </View>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  aboveContent: {
    position: 'absolute',
    left: 0,
    right: 0,
    paddingHorizontal: Spacing.xl,
  },
  sheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: -4 },
    shadowRadius: 12,
    elevation: 8,
    overflow: 'hidden',
  },
  dragArea: {
    // A generous full-width grab bar — the original 8px handle zone was too
    // small to find, which is why the home sheets felt fixed.
    paddingVertical: Spacing.md,
    alignItems: 'center',
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.primary,
  },
  header: {
    paddingHorizontal: Spacing.xl,
  },
  content: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xl,
    gap: Spacing.lg,
  },
});
