import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';

export default function RidesTab() {
  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Text style={styles.title}>Rides</Text>
      </View>
      <View style={styles.center}>
        <Text style={styles.soon}>Your trip history will appear here.</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.white },
  header: { paddingHorizontal: Spacing.xl, paddingVertical: Spacing.md },
  title: { fontFamily: Fonts.extraBold, fontSize: 24, color: Colors.black },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.xl },
  soon: { fontFamily: Fonts.regular, fontSize: 15, color: Colors.mutedText, textAlign: 'center' },
});
