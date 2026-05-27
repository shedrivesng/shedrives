import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// Pulled from the shared design system — same tokens/components as the rider app.
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';

export default function DriverHome() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>SheDrives Driver</Text>
        <Text style={styles.subtitle}>
          Shared theme + components are wired up. Start building driver screens here.
        </Text>
        <PrimaryButton label="Go online" onPress={() => {}} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    gap: Spacing.lg,
    paddingHorizontal: Spacing.xl,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 28,
    color: Colors.black,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.mutedText,
  },
});
