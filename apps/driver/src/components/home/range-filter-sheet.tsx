import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { Animated, Modal, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MapBackground } from '@shedrives/ui/components/map/map-background';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

const MIN_KM = 1;
const MAX_KM = 10;

// Reach circle size on the mini-map, in pixels.
const MIN_DIAMETER = 70;
const MAX_DIAMETER = 240;

const clamp = (n: number, lo: number, hi: number) => Math.min(Math.max(n, lo), hi);

// Map a distance in km to a circle diameter (and back) so the visual reach
// always tracks the selected distance.
const diameterForKm = (km: number) =>
  MIN_DIAMETER + ((km - MIN_KM) / (MAX_KM - MIN_KM)) * (MAX_DIAMETER - MIN_DIAMETER);

const kmForDiameter = (d: number) =>
  MIN_KM + ((d - MIN_DIAMETER) / (MAX_DIAMETER - MIN_DIAMETER)) * (MAX_KM - MIN_KM);

type Props = {
  visible: boolean;
  initialKm: number;
  onClose: () => void;
  onSave: (km: number) => void;
};

export function RangeFilterSheet({ visible, initialKm, onClose, onSave }: Props) {
  const insets = useSafeAreaInsets();
  const [km, setKm] = useState(initialKm);

  // Animated diameter drives the circle + knob; radius (= diameter / 2) is
  // derived once and reused for the border radius and knob offset.
  const diameter = useRef(new Animated.Value(diameterForKm(initialKm))).current;
  const radius = useRef(Animated.divide(diameter, 2)).current;
  const startDiameter = useRef(diameterForKm(initialKm));

  // Reset to the saved range each time the sheet opens.
  useEffect(() => {
    if (visible) {
      setKm(initialKm);
      diameter.stopAnimation();
      diameter.setValue(diameterForKm(initialKm));
    }
  }, [visible, initialKm, diameter]);

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        diameter.stopAnimation((value) => {
          startDiameter.current = value;
        });
        Haptics.selectionAsync();
      },
      onPanResponderMove: (_, g) => {
        // Knob sits on the right edge, so the circle grows on both sides: 2× dx.
        const next = clamp(startDiameter.current + g.dx * 2, MIN_DIAMETER, MAX_DIAMETER);
        diameter.setValue(next);
        setKm(Math.round(kmForDiameter(next)));
      },
      onPanResponderRelease: (_, g) => {
        // Snap the circle to the nearest whole-km radius.
        const released = clamp(startDiameter.current + g.dx * 2, MIN_DIAMETER, MAX_DIAMETER);
        const snapped = clamp(Math.round(kmForDiameter(released)), MIN_KM, MAX_KM);
        setKm(snapped);
        Animated.spring(diameter, {
          toValue: diameterForKm(snapped),
          useNativeDriver: false,
          friction: 7,
          tension: 60,
        }).start();
      },
    })
  ).current;

  const handleSave = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onSave(km);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { paddingBottom: insets.bottom + Spacing.lg }]}
          onPress={(e) => e.stopPropagation()}>
          <View style={styles.handle} />

          <View style={styles.titleBlock}>
            <Text style={styles.title}>Set your reach</Text>
            <Text style={styles.subtitle}>
              Drag the edge of the circle to choose how far riders can reach you.
            </Text>
          </View>

          {/* Mini-map preview with the driver at the centre and a draggable reach circle */}
          <View style={styles.map}>
            <MapBackground />

            <Animated.View
              pointerEvents="none"
              style={[
                styles.reachCircle,
                { width: diameter, height: diameter, borderRadius: radius },
              ]}
            />

            <View pointerEvents="none" style={styles.carPin}>
              <Ionicons name="car-sport" size={22} color={Colors.white} />
            </View>

            {/* Drag knob on the right edge of the circle */}
            <Animated.View
              {...pan.panHandlers}
              hitSlop={{ top: 16, bottom: 16, left: 16, right: 16 }}
              style={[styles.knob, { transform: [{ translateX: radius }] }]}>
              <Ionicons name="resize" size={16} color={Colors.primary} />
            </Animated.View>

            <View pointerEvents="none" style={styles.rangeChip}>
              <Text style={styles.rangeChipText}>{km} km reach</Text>
            </View>
          </View>

          <PrimaryButton label="Save" onPress={handleSave} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const MAP_HEIGHT = 300;
const KNOB_SIZE = 36;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingTop: Spacing.md,
    paddingHorizontal: Spacing.xl,
    gap: Spacing.lg,
  },
  handle: {
    width: 48,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.pillBackground,
    alignSelf: 'center',
  },
  titleBlock: {
    gap: Spacing.xs,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 22,
    color: Colors.black,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.mutedText,
  },
  map: {
    height: MAP_HEIGHT,
    borderRadius: Radius.lg,
    backgroundColor: Colors.lightGray,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reachCircle: {
    position: 'absolute',
    backgroundColor: 'rgba(255,20,147,0.15)',
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  carPin: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: Colors.white,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  knob: {
    position: 'absolute',
    width: KNOB_SIZE,
    height: KNOB_SIZE,
    borderRadius: KNOB_SIZE / 2,
    backgroundColor: Colors.white,
    borderWidth: 2,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  rangeChip: {
    position: 'absolute',
    bottom: Spacing.md,
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  rangeChipText: {
    fontFamily: Fonts.bold,
    fontSize: 13,
    color: Colors.primary,
  },
});
