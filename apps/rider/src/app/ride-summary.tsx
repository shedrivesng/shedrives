import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

import { NEARBY_DRIVERS, RIDE_TYPES } from '@/data/booking';

function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`;
}

export default function RideSummaryScreen() {
  const params = useLocalSearchParams<{ driverId?: string; rideTypeId?: string }>();

  const driver =
    NEARBY_DRIVERS.find((d) => d.id === params.driverId) ?? NEARBY_DRIVERS[0];
  const rideType =
    RIDE_TYPES.find((r) => r.id === params.rideTypeId) ?? RIDE_TYPES[0];
  const firstName = driver.name.split(' ')[0];

  // Fare transparency: base + time/distance + the portion added by traffic.
  const fare = rideType.priceNgn;
  const baseFare = Math.round(fare * 0.6);
  const timeDistance = Math.round(fare * 0.3);
  const trafficSurcharge = fare - baseFare - timeDistance;

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <SafeAreaView style={styles.flex} edges={['top', 'bottom']}>
        <View style={styles.content}>
          <View style={styles.badge}>
            <Ionicons name="checkmark" size={40} color={Colors.white} />
          </View>
          <Text style={styles.title}>Ride completed</Text>
          <Text style={styles.subtitle}>Your trip with {firstName} has ended.</Text>

          <View style={styles.card}>
            <Row label="Base fare" value={formatNaira(baseFare)} />
            <View style={styles.cardDivider} />
            <Row label="Time & distance" value={formatNaira(timeDistance)} />
            <View style={styles.cardDivider} />
            <Row label="Traffic surcharge" value={formatNaira(trafficSurcharge)} />
            <View style={styles.cardDivider} />
            <Row label="Total fare" value={formatNaira(fare)} emphasized />
          </View>

          <Text style={styles.payNote}>
            Pay {firstName} {formatNaira(fare)} directly — in cash or by transfer.
          </Text>
        </View>

        <View style={styles.footer}>
          <PrimaryButton label="Done" onPress={() => router.replace('/(tabs)/home' as Href)} />
        </View>
      </SafeAreaView>
    </View>
  );
}

function Row({ label, value, emphasized }: { label: string; value: string; emphasized?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, emphasized && styles.rowValueEmphasized]}>{value}</Text>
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
    paddingVertical: Spacing.sm,
  },
  rowLabel: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.mutedText,
  },
  rowValue: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  rowValueEmphasized: {
    fontFamily: Fonts.extraBold,
    fontSize: 18,
    color: Colors.primary,
  },
  cardDivider: {
    height: 1,
    backgroundColor: Colors.lightGray,
  },
  payNote: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.mutedText,
    textAlign: 'center',
    paddingHorizontal: Spacing.md,
  },
  footer: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
  },
});
