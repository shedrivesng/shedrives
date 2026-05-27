import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SosButton } from '@shedrives/ui/components/shared/sos-button';
import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';

type Props = {
  title: string;
  onBack?: () => void;
  onSos?: () => void;
  showBack?: boolean;
  showSos?: boolean;
  rightSlot?: React.ReactNode;
};

export function TabsHeader({
  title,
  onBack,
  onSos,
  showBack = false,
  showSos = true,
  rightSlot,
}: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.leftGroup}>
        {showBack ? (
          <Pressable onPress={onBack} hitSlop={10} style={styles.iconButton}>
            <Ionicons name="chevron-back" size={24} color={Colors.black} />
          </Pressable>
        ) : null}
        <Text style={styles.title}>{title}</Text>
      </View>
      {rightSlot ? rightSlot : showSos ? <SosButton onPress={onSos} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  iconButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 24,
    color: Colors.black,
  },
});
