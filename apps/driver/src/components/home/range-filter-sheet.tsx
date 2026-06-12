import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { LayoutChangeEvent, Modal, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

const MIN_KM = 1;
const MAX_KM = 10;
const KNOB_SIZE = 28;

const clamp = (n: number, lo: number, hi: number) => Math.min(Math.max(n, lo), hi);

type Props = {
  visible: boolean;
  initialKm: number;
  onClose: () => void;
  onSave: (km: number) => void;
};

// A plain whole-km slider. The visual "reach circle" now lives on the Home map
// itself, so this sheet just captures the distance and reflects it back there.
export function RangeFilterSheet({ visible, initialKm, onClose, onSave }: Props) {
  const insets = useSafeAreaInsets();
  const [km, setKm] = useState(initialKm);

  // Track width (measured) and the usable travel for the knob centre.
  const [trackWidth, setTrackWidth] = useState(0);
  const travel = Math.max(0, trackWidth - KNOB_SIZE);

  // Refs so the (once-created) pan responder reads the latest km / travel.
  const kmRef = useRef(km);
  kmRef.current = km;
  const travelRef = useRef(travel);
  travelRef.current = travel;
  const startPx = useRef(0);

  // Reset to the saved range each time the sheet opens.
  useEffect(() => {
    if (visible) setKm(initialKm);
  }, [visible, initialKm]);

  const fraction = (MAX_KM - MIN_KM === 0 ? 0 : (km - MIN_KM) / (MAX_KM - MIN_KM));
  const knobLeft = fraction * travel;

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        const f = (kmRef.current - MIN_KM) / (MAX_KM - MIN_KM);
        startPx.current = f * travelRef.current;
        Haptics.selectionAsync();
      },
      onPanResponderMove: (_, g) => {
        const t = travelRef.current;
        if (t <= 0) return;
        const px = clamp(startPx.current + g.dx, 0, t);
        const next = Math.round(MIN_KM + (px / t) * (MAX_KM - MIN_KM));
        if (next !== kmRef.current) setKm(next);
      },
    })
  ).current;

  const onTrackLayout = (e: LayoutChangeEvent) => setTrackWidth(e.nativeEvent.layout.width);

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
              Choose how far out riders can reach you. Your reach shows as a circle on the map.
            </Text>
          </View>

          <Text style={styles.value}>
            {km} <Text style={styles.valueUnit}>km</Text>
          </Text>

          {/* Slider */}
          <View style={styles.sliderRow}>
            <View style={styles.track} onLayout={onTrackLayout}>
              <View style={[styles.trackFill, { width: knobLeft + KNOB_SIZE / 2 }]} />
              <View
                {...pan.panHandlers}
                hitSlop={{ top: 16, bottom: 16, left: 8, right: 8 }}
                style={[styles.knob, { left: knobLeft }]}
              />
            </View>
          </View>
          <View style={styles.scaleRow}>
            <Text style={styles.scaleLabel}>{MIN_KM} km</Text>
            <Text style={styles.scaleLabel}>{MAX_KM} km</Text>
          </View>

          <PrimaryButton label="Save" onPress={handleSave} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const TRACK_HEIGHT = 6;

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
  value: {
    fontFamily: Fonts.extraBold,
    fontSize: 44,
    color: Colors.primary,
    textAlign: 'center',
  },
  valueUnit: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    color: Colors.mutedText,
  },
  sliderRow: {
    justifyContent: 'center',
    paddingVertical: Spacing.sm,
  },
  track: {
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT / 2,
    backgroundColor: Colors.lightGray,
    justifyContent: 'center',
  },
  trackFill: {
    position: 'absolute',
    left: 0,
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT / 2,
    backgroundColor: Colors.primary,
  },
  knob: {
    position: 'absolute',
    top: TRACK_HEIGHT / 2 - KNOB_SIZE / 2,
    width: KNOB_SIZE,
    height: KNOB_SIZE,
    borderRadius: KNOB_SIZE / 2,
    backgroundColor: Colors.white,
    borderWidth: 3,
    borderColor: Colors.primary,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  scaleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: -Spacing.sm,
  },
  scaleLabel: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.mutedText,
  },
});
