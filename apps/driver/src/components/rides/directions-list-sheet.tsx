import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';

import type { TurnStep } from '@/lib/location';
import { maneuverIcon } from './turn-directions-card';

type Props = {
  visible: boolean;
  steps: TurnStep[];
  // Final destination row label (pickup or drop-off address).
  destinationLabel: string;
  onClose: () => void;
};

/**
 * Full turn-by-turn list, opened from the black directions card. Dark panel
 * matching the Uber "Directions" screen. The speaker icon is shown but inert —
 * voice guidance is deferred.
 */
export function DirectionsListSheet({ visible, steps, destinationLabel, onClose }: Props) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <SafeAreaView edges={['top']} style={styles.panel}>
          <View style={styles.header}>
            <Pressable onPress={onClose} hitSlop={10} style={styles.headerBtn}>
              <Ionicons name="chevron-up" size={22} color={Colors.white} />
            </Pressable>
            <Text style={styles.title}>Directions</Text>
            {/* Voice guidance deferred — the speaker is decorative for now. */}
            <View style={styles.headerBtn}>
              <Ionicons name="volume-mute" size={20} color="rgba(255,255,255,0.6)" />
            </View>
          </View>

          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {steps.map((s, i) => (
              <View key={i} style={styles.row}>
                <MaterialIcons name={maneuverIcon(s.maneuver)} size={24} color={Colors.white} />
                <View style={styles.rowText}>
                  {s.distanceText ? <Text style={styles.distance}>{s.distanceText}</Text> : null}
                  <Text style={styles.instruction}>{s.instruction}</Text>
                </View>
              </View>
            ))}

            <View style={[styles.row, styles.destRow]}>
              <Ionicons name="flag" size={22} color={Colors.primary} />
              <View style={styles.rowText}>
                <Text style={styles.destText}>{destinationLabel}</Text>
              </View>
            </View>
          </ScrollView>
        </SafeAreaView>

        {/* Tap the dimmed lower area to dismiss. */}
        <Pressable style={styles.dismissArea} onPress={onClose} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  panel: {
    backgroundColor: '#111',
    maxHeight: '70%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  headerBtn: {
    width: 32,
    alignItems: 'center',
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.white,
  },
  list: {
    paddingHorizontal: Spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  distance: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: 'rgba(255,255,255,0.6)',
  },
  instruction: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.white,
  },
  destRow: {
    borderBottomWidth: 0,
  },
  destText: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.white,
  },
  dismissArea: {
    flex: 1,
  },
});
