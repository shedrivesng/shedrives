import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { completeRide, createRating, getRide, ratePerMinuteFor, type Ride } from '@shedrives/api';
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
  const [ride, setRide] = useState<Ride | null>(null);
  const [copied, setCopied] = useState(false);

  // Finalise the trip record + prompt for a rating the moment the rider lands.
  // Also pull the ride row for the metered fare and the driver's payout account
  // (snapshotted at accept time — the rider can't read the driver's profile).
  useEffect(() => {
    if (!params.rideId) return;
    completeRide(params.rideId).catch(() => {});
    getRide(params.rideId)
      .then((r) => r && setRide(r))
      .catch(() => {});
    setRatingOpen(true);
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

  // The fare is time-based: the tier's per-minute rate × trip minutes, with any
  // slow-traffic stretch already billed at half on the driver's meter. Prefer the
  // metered fare stored on the ride row; fall back to the param/estimate.
  const fare = ride?.fare ?? (params.fare ? Number(params.fare) : rideType.priceNgn);
  const perMinute = ride?.rate_per_min ?? ratePerMinuteFor(params.rideTypeId);

  // Driver's payout account, snapshotted onto the ride at accept time.
  const accountNumber = ride?.driver_account_number ?? null;
  const bankName = ride?.driver_bank_name ?? null;
  const accountName = ride?.driver_account_name ?? null;
  // How the rider chose to pay (defaults to cash). Drives what this card shows.
  const paymentMethod = ride?.payment_method ?? 'cash';

  const copyAccount = async () => {
    if (!accountNumber) return;
    await Clipboard.setStringAsync(accountNumber);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <SafeAreaView style={styles.flex} edges={['top', 'bottom']}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.badge}>
            <Ionicons name="checkmark" size={40} color={Colors.white} />
          </View>
          <Text style={styles.title}>Ride completed</Text>
          <Text style={styles.subtitle}>Your trip with {firstName} has ended.</Text>

          <View style={styles.card}>
            <Row label={rideType.name} value={`₦${perMinute}/min`} />
            <View style={styles.cardDivider} />
            <Row label="Total fare" value={formatNaira(fare)} emphasized />
          </View>

          {/* Pay your driver — SheDrives holds no money; the rider transfers direct. */}
          <View style={styles.payCard}>
            <View style={styles.payHeader}>
              <View style={styles.payIcon}>
                <Ionicons
                  name={paymentMethod === 'transfer' ? 'card-outline' : 'cash-outline'}
                  size={20}
                  color={Colors.primary}
                />
              </View>
              <View style={styles.payHeaderText}>
                <Text style={styles.payTitle}>
                  Pay {firstName} {paymentMethod === 'transfer' ? 'by transfer' : 'in cash'}
                </Text>
                <Text style={styles.payAmount}>{formatNaira(fare)}</Text>
              </View>
            </View>

            {paymentMethod === 'transfer' ? (
              accountNumber ? (
                <View style={styles.payDetails}>
                  {bankName ? <PayRow label="Bank" value={bankName} /> : null}
                  <View style={styles.acctRow}>
                    <View style={styles.acctTextWrap}>
                      <Text style={styles.payRowLabel}>Account number</Text>
                      <Text style={styles.acctNumber} selectable>
                        {accountNumber}
                      </Text>
                    </View>
                    <Pressable onPress={copyAccount} hitSlop={8} style={styles.copyBtn}>
                      <Ionicons
                        name={copied ? 'checkmark' : 'copy-outline'}
                        size={16}
                        color={Colors.primary}
                      />
                      <Text style={styles.copyText}>{copied ? 'Copied' : 'Copy'}</Text>
                    </Pressable>
                  </View>
                  {accountName ? <PayRow label="Account name" value={accountName} /> : null}
                </View>
              ) : (
                <Text style={styles.payFallback}>
                  {firstName} hasn't added a payout account yet — ask for their bank details to
                  transfer, or pay in cash.
                </Text>
              )
            ) : (
              <Text style={styles.payFallback}>
                Hand {firstName} {formatNaira(fare)} in cash at the end of your trip.
              </Text>
            )}

            <View style={styles.payDisclaimerRow}>
              <Ionicons name="information-circle-outline" size={14} color={Colors.mutedText} />
              <Text style={styles.payDisclaimer}>
                You pay your driver directly — SheDrives doesn't handle the payment.
              </Text>
            </View>
          </View>

          <Text style={styles.fareFootnote}>
            Time-based fare. Any stretch in slow traffic (below 15 km/h) is billed at half rate.
          </Text>
        </ScrollView>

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

function PayRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.payRow}>
      <Text style={styles.payRowLabel}>{label}</Text>
      <Text style={styles.payRowValue} numberOfLines={1}>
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
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.xl,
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
  fareFootnote: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 17,
    color: Colors.mutedText,
    textAlign: 'center',
    paddingHorizontal: Spacing.md,
  },
  payCard: {
    width: '100%',
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  payHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  payIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payHeaderText: {
    flex: 1,
    gap: 2,
  },
  payTitle: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.mutedText,
  },
  payAmount: {
    fontFamily: Fonts.extraBold,
    fontSize: 22,
    color: Colors.primary,
  },
  payDetails: {
    borderTopWidth: 1,
    borderTopColor: Colors.lightGray,
    paddingTop: Spacing.md,
    gap: Spacing.sm,
  },
  payRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  payRowLabel: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.mutedText,
  },
  payRowValue: {
    flex: 1,
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.black,
    textAlign: 'right',
  },
  acctRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  acctTextWrap: {
    flex: 1,
    gap: 2,
  },
  acctNumber: {
    fontFamily: Fonts.extraBold,
    fontSize: 20,
    letterSpacing: 1,
    color: Colors.black,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
  },
  copyText: {
    fontFamily: Fonts.bold,
    fontSize: 13,
    color: Colors.primary,
  },
  payFallback: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.mutedText,
    borderTopWidth: 1,
    borderTopColor: Colors.lightGray,
    paddingTop: Spacing.md,
  },
  payDisclaimerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 10,
  },
  payDisclaimer: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 17,
    color: Colors.mutedText,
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
