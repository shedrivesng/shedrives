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
  collapsedHeight: number;
  expandedHeight: number;
  children: React.ReactNode;
  // Optional slot rendered just above the sheet; it tracks the sheet's
  // animated top edge so it slides up/down as the sheet opens/closes.
  aboveContent?: React.ReactNode;
  aboveOffset?: number;
};

export function DraggableSheet({
  collapsedHeight,
  expandedHeight,
  children,
  aboveContent,
  aboveOffset = 12,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const heightAnim = useRef(new Animated.Value(collapsedHeight)).current;
  const dragStartHeight = useRef(collapsedHeight);

  const animateTo = (target: number, newExpanded: boolean) => {
    Animated.spring(heightAnim, {
      toValue: target,
      useNativeDriver: false,
      bounciness: 4,
      speed: 14,
    }).start();
    setExpanded(newExpanded);
  };

  const togglePress = () => {
    animateTo(expanded ? collapsedHeight : expandedHeight, !expanded);
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dy) > 4,
        onPanResponderGrant: () => {
          dragStartHeight.current = expanded ? expandedHeight : collapsedHeight;
        },
        onPanResponderMove: (_, gesture) => {
          const next = Math.max(
            collapsedHeight,
            Math.min(expandedHeight, dragStartHeight.current - gesture.dy)
          );
          heightAnim.setValue(next);
        },
        onPanResponderRelease: (_, gesture) => {
          const released = dragStartHeight.current - gesture.dy;
          const midpoint = (collapsedHeight + expandedHeight) / 2;
          if (released > midpoint) {
            animateTo(expandedHeight, true);
          } else {
            animateTo(collapsedHeight, false);
          }
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [expanded, collapsedHeight, expandedHeight]
  );

  return (
    <>
      {aboveContent ? (
        <Animated.View
          pointerEvents="box-none"
          style={[styles.aboveContent, { bottom: Animated.add(heightAnim, new Animated.Value(aboveOffset)) }]}>
          {aboveContent}
        </Animated.View>
      ) : null}

      <Animated.View style={[styles.sheet, { height: heightAnim }]}>
        <Pressable onPress={togglePress} {...panResponder.panHandlers} style={styles.dragArea}>
          <View style={styles.handle} />
        </Pressable>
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
    paddingVertical: Spacing.sm,
    alignItems: 'center',
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.primary,
  },
  content: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xl,
    gap: Spacing.lg,
  },
});
