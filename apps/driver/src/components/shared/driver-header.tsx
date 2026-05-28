import { StyleSheet, Text, View } from 'react-native';

import { SosButton } from '@shedrives/ui/components/shared/sos-button';
import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';

type Props = {
  title?: string;
  onSos?: () => void;
  rightSlot?: React.ReactNode;
};

// Top bar shared across driver tabs: page title on the left, an optional slot
// (e.g. filter chips) and the SOS button grouped on the right.
export function DriverHeader({ title, onSos, rightSlot }: Props) {
  return (
    <View style={styles.row}>
      {title ? <Text style={styles.title}>{title}</Text> : <View />}
      <View style={styles.rightCluster}>
        {rightSlot}
        <SosButton onPress={onSos} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 24,
    color: Colors.black,
  },
  rightCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
});
