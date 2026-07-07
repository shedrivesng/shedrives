import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`;
}

export default function ScheduleSuccessScreen() {
  const { windowLabel, destination, driverName, fare } = useLocalSearchParams<{
    windowLabel?: string;
    destination?: string;
    driverName?: string;
    fare?: string;
  }>();

  const fareValue = Number(fare) || 0;

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <SafeAreaView style={styles.flex} edges={['top', 'bottom']}>
        <View style={styles.content}>
          <View style={styles.badge}>
            <Ionicons name="checkmark" size={40} color={Colors.white} />
          </View>
          <Text style={styles.title}>Ride scheduled</Text>
          <Text style={styles.subtitle}>
            We’ll remind you before pickup. You can manage this ride from your profile.
          </Text>

          <View style={styles.card}>
            <Row label="When" value={windowLabel ?? 'Scheduled'} emphasized />
            <View style={styles.divider} />
            <Row label="Drop-off" value={destination ?? '-'} />
            <View style={styles.divider} />
            <Row label="Driver" value={driverName ?? '-'} />
            <View style={styles.divider} />
            <Row label="Estimated fare" value={formatNaira(fareValue)} />
          </View>
        </View>

        <View style={styles.footer}>
          {/* <PrimaryButton
            label="View scheduled rides"
            onPress={() => router.replace('/profile/scheduled-rides' as Href)}
          /> */}
          <PrimaryButton
            label="Back to home"
            variant="secondary"
            onPress={() => router.replace('/(tabs)/home' as Href)}
          />
        </View>
      </SafeAreaView>
    </View>
  );
}

function Row({ label, value, emphasized }: { label: string; value: string; emphasized?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text
        style={[styles.rowValue, emphasized && styles.rowValueEmphasized]}
        numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  flex: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    gap: Spacing.md,
  },
  badge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.success,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 24,
    color: Colors.black,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 21,
    color: Colors.mutedText,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  card: {
    width: '100%',
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    padding: Spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  rowLabel: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.mutedText,
  },
  rowValue: {
    flexShrink: 1,
    textAlign: 'right',
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  rowValueEmphasized: {
    color: Colors.primary,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.lightGray,
  },
  footer: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xl,
    gap: Spacing.sm,
  },
});
