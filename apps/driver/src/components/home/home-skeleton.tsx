import { StyleSheet, View } from 'react-native';

import { Spacing } from '@shedrives/ui/constants/theme';

import { Skeleton } from '@/components/shared/skeleton';

export function HomeSkeleton() {
  return (
    <View style={styles.scroll}>
      <Skeleton height={190} radius={16} />
      <Skeleton height={170} radius={16} />
      <View style={styles.row}>
        <Skeleton width={180} height={22} radius={6} />
        <Skeleton width={70} height={24} radius={12} />
      </View>
      <Skeleton height={180} radius={16} />
      <Skeleton height={180} radius={16} />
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
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.lg,
  },
});
