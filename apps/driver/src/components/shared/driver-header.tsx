import { StyleSheet, View } from 'react-native';

import { SosButton } from '@shedrives/ui/components/shared/sos-button';
import { Spacing } from '@shedrives/ui/constants/theme';

type Props = {
  onSos?: () => void;
};

// Minimal top bar shared across driver tabs: just the SOS button, right-aligned.
export function DriverHeader({ onSos }: Props) {
  return (
    <View style={styles.row}>
      <SosButton onPress={onSos} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
  },
});
