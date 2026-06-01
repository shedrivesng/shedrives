import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts } from '@shedrives/ui/constants/theme';

type Props = {
  rangeKm: number;
  onPress?: () => void;
};

export function RangePinButton({ rangeKm, onPress }: Props) {
  return (
    <Pressable onPress={onPress} style={styles.pill} hitSlop={6}>
      <Ionicons name="navigate-circle-outline" size={22} color={Colors.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: Colors.white,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
});
