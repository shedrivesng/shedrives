import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { completeRide, createRating } from '@shedrives/api';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

import { NEARBY_DRIVERS, RIDE_TYPES } from '@/data/booking';

function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`;
}

export default function RideSummaryScreen() {
  const params = useLocalSearchParams<{
    rideId?: string;
    driverId?: string;
    rideTypeId?: string;
    fare?: string;
    driverName?: string;
  }>();

  const [ratingOpen, setRatingOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Finalise the trip record + prompt for a rating the moment the rider lands.
  useEffect(() => {
    if (params.rideId) {
      completeRide(params.rideId).catch(() => {});
      setRatingOpen(true);
    }
  }, [params.rideId]);

  const driver =
    NEARBY_DRIVERS.find((d) => d.id === params.driverId) ?? NEARBY_DRIVERS[0];
  const rideType =
    RIDE_TYPES.find((r) => r.id === params.rideTypeId) ?? RIDE_TYPES[0];
  const firstName = (params.driverName ?? driver.name).split(' ')[0];

  const submitRating = async () => {
    if (rating === 0 || submitting) return;
    setSubmitting(true);
    try {
      await createRating({
        rideId: params.rideId,
        driverId: params.driverId ?? null,
        rating,
        message: comment.trim() || null,
      });
    } catch {
      /* non-fatal — don't block the rider on a failed rating */
    } finally {
      setSubmitting(false);
      setRatingOpen(false);
    }
  };

  // Fare transparency: base + time/distance + the portion added by traffic.
  const fare = params.fare ? Number(params.fare) : rideType.priceNgn;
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

      {/* Rate-your-driver prompt. */}
      <Modal visible={ratingOpen} transparent animationType="slide" onRequestClose={() => setRatingOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.sheetAvoider}>
          <View style={styles.sheetBackdrop}>
            <View style={styles.sheet}>
              <View style={styles.sheetHandle} />
              <Text style={styles.sheetTitle}>Rate your trip</Text>
              <Text style={styles.sheetSubtitle}>How was your ride with {firstName}?</Text>

              <View style={styles.stars}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Pressable key={n} onPress={() => setRating(n)} hitSlop={6}>
                    <Ionicons
                      name={n <= rating ? 'star' : 'star-outline'}
                      size={40}
                      color={n <= rating ? Colors.warning : Colors.inputBorder}
                    />
                  </Pressable>
                ))}
              </View>

              <TextInput
                value={comment}
                onChangeText={setComment}
                placeholder="Add a comment (optional)"
                placeholderTextColor={Colors.mutedText}
                style={styles.commentInput}
                multiline
              />

              <PrimaryButton
                label={submitting ? 'Submitting…' : 'Submit rating'}
                onPress={submitRating}
                disabled={rating === 0 || submitting}
              />
              <Pressable onPress={() => setRatingOpen(false)} hitSlop={8} style={styles.skip}>
                <Text style={styles.skipText}>Skip</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
  sheetAvoider: {
    flex: 1,
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.inactiveDot,
    marginBottom: Spacing.sm,
  },
  sheetTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 22,
    color: Colors.black,
    textAlign: 'center',
  },
  sheetSubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.mutedText,
    textAlign: 'center',
  },
  stars: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
  },
  commentInput: {
    minHeight: 64,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.black,
    textAlignVertical: 'top',
  },
  skip: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  skipText: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.mutedText,
  },
});
