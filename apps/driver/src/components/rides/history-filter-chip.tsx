import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';

type Props = {
  label: string;
  active?: boolean;
  leadingIcon?: 'swap-vertical';
  onPress?: () => void;
};

export function HistoryFilterChip({ label, active, leadingIcon, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, active && styles.chipActive]}
      hitSlop={4}>
      <View style={styles.inner}>
        {leadingIcon ? (
          <Ionicons
            name={leadingIcon}
            size={14}
            color={active ? Colors.primary : Colors.darkGray}
          />
        ) : null}
        <Text style={[styles.text, active && styles.textActive]}>{label}</Text>
        <Ionicons
          name="chevron-down"
          size={14}
          color={active ? Colors.primary : Colors.darkGray}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#e2e2e2',
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    backgroundColor: Colors.white,
    height: 35,
  },
  chipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.pillBackground,
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  text: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.darkGray,
  },
  textActive: {
    color: Colors.primary,
  },
});
