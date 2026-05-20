import { StyleSheet, View } from 'react-native';

import { Colors, Spacing } from '@/constants/theme';

type Props = {
  count: number;
  activeIndex: number;
};

export function PaginationDots({ count, activeIndex }: Props) {
  return (
    <View style={styles.row}>
      {Array.from({ length: count }).map((_, i) => {
        const isActive = i === activeIndex;
        return (
          <View
            key={i}
            style={[
              styles.dot,
              isActive ? styles.dotActive : styles.dotInactive,
            ]}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  dotInactive: {
    width: 6,
    backgroundColor: Colors.inactiveDot,
  },
  dotActive: {
    width: 28,
    backgroundColor: Colors.primary,
  },
});
