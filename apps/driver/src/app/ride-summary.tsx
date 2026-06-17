import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getRide, ratePerMinuteFor } from '@shedrives/api';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

import { formatDuration } from '@/lib/fare';

export default function RideSummaryScreen() {
  const { id, seconds, fare } = useLocalSearchParams<{
    id: string;
    seconds: string;
    fare?: string;
  }>();
  // Name the rider and recover the tier rate from the real completed ride row.
  const [riderName, setRiderName] = useState('Rider');
  const [perMinute, setPerMinute] = useState<number>(ratePerMinuteFor(undefined));
  const [payment, setPayment] = useState<'cash' | 'transfer'>('cash');

  useEffect(() => {
    if (!id) return;
    let active = true;
    getRide(id)
      .then((ride) => {
        if (!active || !ride) return;
        if (ride.rider_name) setRiderName(ride.rider_name);
        setPerMinute(ride.rate_per_min ?? ratePerMinuteFor(ride.ride_type));
        setPayment(ride.payment_method ?? 'cash');
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [id]);

  const totalSeconds = Number(seconds) || 0;
  const minutes = totalSeconds / 60;
  // Total comes from the live meter (already includes any traffic half-rate);
  // fall back to a flat rate × minutes only if the meter figure didn't arrive.
  const total = fare != null ? Number(fare) : Math.round(minutes * perMinute);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <SafeAreaView style={styles.flex} edges={['top', 'bottom']}>
        <View style={styles.content}>
          <View style={styles.badge}>
            <Ionicons name="checkmark" size={40} color={Colors.white} />
          </View>
          <Text style={styles.title}>Ride completed</Text>
          <Text style={styles.subtitle}>Trip with {riderName} has ended.</Text>

          <View style={styles.card}>
            <Row label="Duration" value={formatDuration(totalSeconds)} />
            <View style={styles.cardDivider} />
            <Row label="Rate" value={`₦${perMinute}/min`} />
            <View style={styles.cardDivider} />
            <Row label="Minutes billed" value={minutes.toFixed(1)} />
            <View style={styles.cardDivider} />
            <Row label="Total fare" value={`₦${total.toLocaleString()}`} emphasized />
            <View style={styles.cardDivider} />
            <Row label="Paid by" value={payment === 'transfer' ? 'Bank transfer' : 'Cash'} />
          </View>
        </View>

        <View style={styles.footer}>
          <PrimaryButton label="Done" onPress={() => router.replace({ pathname: '/rides'})} />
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
  footer: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
  },
});
