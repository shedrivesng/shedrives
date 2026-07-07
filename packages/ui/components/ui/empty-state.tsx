import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '../../constants/theme';

type Props = {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  body?: string;
  // Optional call-to-action, shown as a pink pill INSIDE the empty state so the
  // next step lives right where the user is looking (rather than a stray button
  // at the bottom of the screen).
  actionLabel?: string;
  onAction?: () => void;
  // Optional leading icon for the action pill, e.g. 'add' for "Add a place".
  actionIcon?: React.ComponentProps<typeof Ionicons>['name'];
  // Optional lower-emphasis link under the pill (a second, secondary path such
  // as "Import from contacts"). Rendered as a quiet text link, not a pill.
  secondaryLabel?: string;
  onSecondary?: () => void;
  secondaryIcon?: React.ComponentProps<typeof Ionicons>['name'];
};

/**
 * Shared empty state. The glyph is intentionally quiet — a small muted-gray icon
 * resting in a soft neutral circle — so the title carries the message and brand
 * pink is spent only on the action. One restyle here lifts every list screen.
 */
export function EmptyState({
  icon,
  title,
  body,
  actionLabel,
  onAction,
  actionIcon,
  secondaryLabel,
  onSecondary,
  secondaryIcon,
}: Props) {
  return (
    <View style={styles.root}>
      <View style={styles.iconCircle}>
        <Ionicons name={icon} size={26} color={Colors.iconMuted} />
      </View>
      <Text style={styles.title}>{title}</Text>
      {body ? <Text style={styles.body}>{body}</Text> : null}
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} hitSlop={8} style={styles.action}>
          {actionIcon ? <Ionicons name={actionIcon} size={16} color={Colors.primary} /> : null}
          <Text style={styles.actionText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
      {secondaryLabel && onSecondary ? (
        <Pressable onPress={onSecondary} hitSlop={8} style={styles.secondary}>
          {secondaryIcon ? (
            <Ionicons name={secondaryIcon} size={15} color={Colors.primary} />
          ) : null}
          <Text style={styles.secondaryText}>{secondaryLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxxl,
    paddingHorizontal: Spacing.xl,
    gap: Spacing.sm,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.lightGray,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 17,
    color: Colors.black,
    textAlign: 'center',
  },
  body: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.mutedText,
    textAlign: 'center',
    maxWidth: 260,
  },
  action: {
    marginTop: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.sm + 2,
    paddingHorizontal: Spacing.xl,
  },
  actionText: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.primary,
  },
  secondary: {
    marginTop: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.xs,
  },
  secondaryText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.primaryDark,
    textDecorationLine: "underline",
  },
});
