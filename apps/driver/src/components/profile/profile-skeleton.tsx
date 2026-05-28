import { StyleSheet, View } from 'react-native';

import { Spacing } from '@shedrives/ui/constants/theme';

import { Skeleton } from '@/components/shared/skeleton';

export function ProfileSkeleton() {
  return (
    <View style={styles.scroll}>
      <View style={styles.avatarBlock}>
        <Skeleton width={104} height={104} radius={52} />
        <Skeleton width={160} height={24} radius={6} />
        <View style={styles.tierRow}>
          <Skeleton width={90} height={20} radius={12} />
          <Skeleton width={110} height={14} radius={4} />
        </View>
      </View>
      <View style={styles.row}>
        <View style={styles.flex}>
          <Skeleton height={64} radius={12} />
        </View>
        <View style={styles.flex}>
          <Skeleton height={64} radius={12} />
        </View>
      </View>
      <View style={styles.menuList}>
        <Skeleton height={68} radius={12} />
        <Skeleton height={68} radius={12} />
        <Skeleton height={68} radius={12} />
        <Skeleton height={68} radius={12} />
        <Skeleton height={68} radius={12} />
      </View>
      <Skeleton height={48} radius={24} style={styles.logout} />
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: Spacing.xl,
    gap: Spacing.xl,
  },
  avatarBlock: {
    alignItems: 'center',
    gap: Spacing.md,
    paddingTop: Spacing.md,
  },
  tierRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  flex: {
    flex: 1,
  },
  menuList: {
    gap: Spacing.md,
  },
  logout: {
    marginTop: Spacing.md,
  },
});
