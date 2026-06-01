import { Pressable, StyleSheet, Text } from 'react-native';

import { Colors, Fonts } from '../../constants/theme';

type Props = {
  onPress?: () => void;
};

export function MapSosButton({ onPress }: Props) {
  return (
    <Pressable onPress={onPress} hitSlop={8} style={styles.circle}>
      <Text style={styles.asterisk}>✱</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  circle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  asterisk: {
    fontFamily: Fonts.extraBold,
    fontSize: 26,
    color: Colors.primary,
    lineHeight: 28,
  },
});
