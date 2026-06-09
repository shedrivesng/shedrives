import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

type Props = {
  name: string;
  address: string;
  // Icon to show in the leading circle. Recents pass "time-outline"; search
  // results pass an icon derived from the place type.
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  onPress?: () => void;
  onRemove?: () => void;
};

export function RecentPlaceItem({ name, address, icon = 'location-outline', onPress, onRemove }: Props) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.iconCircle}>
        <Ionicons name={icon} size={18} color={Colors.mutedText} />
      </View>
      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={1}>
          {name}
        </Text>
        <Text style={styles.address} numberOfLines={1}>
          {address}
        </Text>
      </View>
      {onRemove ? (
        <Pressable onPress={onRemove} hitSlop={10} style={styles.removeButton}>
          <Ionicons name="close" size={18} color={Colors.mutedText} />
        </Pressable>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.sm,
  },
  pressed: {
    backgroundColor: Colors.lightGray,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.lightGray,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
  },
  name: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
  },
  address: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
    marginTop: 2,
  },
  removeButton: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
