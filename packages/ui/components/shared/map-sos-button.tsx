import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { Colors, Fonts } from '../../constants/theme';
import { SosHelpModal } from './sos-help-modal';

type Props = {
  // Optional extra callback (e.g. haptics/analytics) fired when the button is tapped.
  onPress?: () => void;
};

export function MapSosButton({ onPress }: Props) {
  const [modalVisible, setModalVisible] = useState(false);

  const handlePress = () => {
    onPress?.();
    setModalVisible(true);
  };

  return (
    <>
      <Pressable onPress={handlePress} hitSlop={8} style={styles.circle}>
        <Text style={styles.asterisk}>✱</Text>
      </Pressable>
      <SosHelpModal visible={modalVisible} onClose={() => setModalVisible(false)} />
    </>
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
