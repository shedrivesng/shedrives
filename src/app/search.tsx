import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Fonts, Spacing } from '@/constants/theme';

export default function SearchScreen() {
  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <View style={styles.content}>
        <Text style={styles.title}>Where to?</Text>
        <Text style={styles.subtitle}>
          Destination picker placeholder — we&apos;ll build this next.
        </Text>
        <Pressable onPress={() => router.back()} style={styles.backLink}>
          <Text style={styles.backLinkText}>← Back</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.authBackground },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
    justifyContent: 'center',
    alignItems: 'flex-start',
    gap: Spacing.lg,
  },
  title: { fontFamily: Fonts.extraBold, fontSize: 26, color: Colors.black },
  subtitle: { fontFamily: Fonts.regular, fontSize: 14, color: Colors.mutedText },
  backLink: { paddingVertical: Spacing.sm },
  backLinkText: { fontFamily: Fonts.bold, fontSize: 14, color: Colors.primary },
});
