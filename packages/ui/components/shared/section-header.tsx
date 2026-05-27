import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Spacing } from '../../constants/theme';

type Props = {
  title: string;
  actionLabel?: string;
  actionIcon?: React.ComponentProps<typeof Ionicons>['name'];
  onActionPress?: () => void;
  actionVariant?: 'primary' | 'muted';
};

export function SectionHeader({
  title,
  actionLabel,
  actionIcon,
  onActionPress,
  actionVariant = 'primary',
}: Props) {
  const actionColor = actionVariant === 'primary' ? Colors.primary : Colors.mutedText;

  return (
    <View style={styles.row}>
      <Text style={styles.title}>{title}</Text>
      {actionLabel ? (
        <Pressable onPress={onActionPress} hitSlop={8} style={styles.action}>
          {actionIcon ? <Ionicons name={actionIcon} size={14} color={actionColor} /> : null}
          <Text style={[styles.actionLabel, { color: actionColor }]}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.black,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  actionLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
  },
});
