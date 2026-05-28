import { StyleSheet, View } from 'react-native';

import { Spacing } from '@shedrives/ui/constants/theme';

import { Skeleton } from '@/components/shared/skeleton';

export function RidesSkeleton() {
  return (
    <View style={styles.scroll}>
      <View style={styles.filterRow}>
        <Skeleton width={64} height={28} radius={20} />
        <Skeleton width={64} height={28} radius={20} />
      </View>
      <View style={styles.row}>
        <View style={styles.flex}>
          <Skeleton height={68} radius={12} />
        </View>
        <View style={styles.flex}>
          <Skeleton height={68} radius={12} />
        </View>
      </View>
      <Skeleton width={150} height={24} radius={6} style={styles.heading} />
      <Skeleton height={200} radius={16} />
      <Skeleton height={200} radius={16} />
      <Skeleton height={200} radius={16} />
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: Spacing.xl,
    gap: Spacing.xl,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 4,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  flex: {
    flex: 1,
  },
  heading: {
    marginTop: Spacing.md,
  },
});
