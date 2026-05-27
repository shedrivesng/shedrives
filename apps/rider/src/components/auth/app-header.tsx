import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import { Colors, Spacing } from '@shedrives/ui/constants/theme';

type Props = {
  rightSlot?: React.ReactNode;
  showBack?: boolean;
  onBack?: () => void;
};

export function AppHeader({ rightSlot, showBack, onBack }: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.leftSide}>
        {showBack ? (
          <Pressable onPress={onBack} hitSlop={12} style={styles.backButton}>
            <Ionicons name="chevron-back" size={24} color={Colors.black} />
          </Pressable>
        ) : null}
      </View>
      <View style={styles.rightSide}>
        {rightSlot ?? (
          <Image
            source={require('@/assets/images/logo.png')}
            style={styles.logo}
            contentFit="contain"
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
    minHeight: 56,
  },
  leftSide: {
    width: 32,
    alignItems: 'flex-start',
  },
  rightSide: {
    alignItems: 'flex-end',
  },
  backButton: {
    padding: 2,
  },
  logo: {
    width: 36,
    height: 36,
  },
});
