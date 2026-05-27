import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { Colors } from '@shedrives/ui/constants/theme';

type Props = {
  name: React.ComponentProps<typeof Ionicons>['name'];
  focused: boolean;
};

export function TabBarIcon({ name, focused }: Props) {
  return (
    <View style={styles.wrap}>
      <Ionicons name={name} size={22} color={focused ? Colors.primary : Colors.mutedText} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
