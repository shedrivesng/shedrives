import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '../../constants/theme';
import { SosHelpModal } from './sos-help-modal';

type Props = {
  // Optional extra callback (e.g. haptics/analytics) fired when the button is tapped.
  onPress?: () => void;
  // 'animated' (default) collapses the pill to the symbol on its own; 'static'
  // is just the centred symbol — use it when the button sits on a fixed bg
  // (e.g. a white circle) where the expanding pill would look off-centre.
  variant?: 'animated' | 'static';
};

const PILL_WIDTH = 76;
const SYMBOL_WIDTH = 36;
const HOLD_MS = 800;
const COLLAPSE_MS = 350;

export function SosButton({ onPress, variant = 'animated' }: Props) {
  const progress = useRef(new Animated.Value(1)).current;
  const [modalVisible, setModalVisible] = useState(false);

  const handlePress = () => {
    onPress?.();
    setModalVisible(true);
  };

  // Only the animated variant runs the collapse timer; static is a no-op.
  useFocusEffect(
    useCallback(() => {
      if (variant === 'static') return;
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
    }, [progress, variant])
  );

  const width = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [SYMBOL_WIDTH, PILL_WIDTH],
  });

  return (
    <>
      <Pressable onPress={handlePress} hitSlop={10}>
        {variant === 'static' ? (
          <View style={styles.staticSymbol}>
            <Text style={styles.asterisk}>✱</Text>
          </View>
        ) : (
          <Animated.View style={[styles.pill, { width }]}>
            <Animated.View
              pointerEvents="none"
              style={[StyleSheet.absoluteFillObject, styles.pillBg, { opacity: progress }]}
            />
            <Text style={styles.asterisk}>✱</Text>
            <Animated.Text numberOfLines={1} style={[styles.label, { opacity: progress }]}>
              SOS
            </Animated.Text>
          </Animated.View>
        )}
      </Pressable>
      <SosHelpModal visible={modalVisible} onClose={() => setModalVisible(false)} />
    </>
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
  staticSymbol: {
    width: SYMBOL_WIDTH,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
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
