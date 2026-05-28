import { StyleSheet, View } from 'react-native';

import { Spacing } from '@shedrives/ui/constants/theme';

import { Skeleton } from '@/components/shared/skeleton';

export function WalletSkeleton() {
  return (
    <View style={styles.scroll}>
      <Skeleton height={170} radius={16} />
      <View style={styles.row}>
        <View style={styles.flex}>
          <Skeleton height={88} radius={16} />
        </View>
        <View style={styles.flex}>
          <Skeleton height={88} radius={16} />
        </View>
      </View>
      <Skeleton height={88} radius={16} />
      <View style={styles.sectionHeader}>
        <Skeleton width={150} height={22} radius={6} />
        <Skeleton width={60} height={16} radius={4} />
      </View>
      <Skeleton height={260} radius={16} />
      <Skeleton height={360} radius={16} />
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: Spacing.xl,
    gap: Spacing.lg,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  flex: {
    flex: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
