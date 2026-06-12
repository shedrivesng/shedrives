import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@shedrives/ui/components/shared/screen-header';
import { useToast } from '@shedrives/ui/components/shared/toast';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

import { formatNaira, removeScheduledRide } from '@/data/scheduled-rides';

// Where the rider sends the cancellation fee. Mock account until a backend /
// payment provider is wired up.
const PAYMENT_DETAILS = {
  bank: 'Wema Bank',
  accountName: 'SheDrives Technologies Ltd',
  accountNumber: '0123456789',
};

// Rider has 15 minutes to send the transfer before the hold is released.
const PAY_WINDOW_SECONDS = 15 * 60;

function formatCountdown(total: number): string {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function DescheduleRideScreen() {
  const toast = useToast();
  const { id, price } = useLocalSearchParams<{ id?: string; price?: string }>();

  // The cancellation fee is 20% of the trip fare.
  const fee = Math.max(0, Math.round((Number(price) || 0) * 0.2));

  const [secondsLeft, setSecondsLeft] = useState(PAY_WINDOW_SECONDS);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const t = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [secondsLeft]);

  const handlePaid = () => {
    if (processing) return;
    setProcessing(true);
    // Simulate the app confirming the transfer landed, then remove the booking.
    setTimeout(async () => {
      try {
        if (id) await removeScheduledRide(id);
        toast.show({ message: 'Ride descheduled', tone: 'success' });
        router.replace('/(tabs)/home');
      } catch (e) {
        toast.show({
          message: e instanceof Error ? e.message : 'Could not deschedule the ride',
          tone: 'error',
        });
      } finally {
        setProcessing(false);
      }
    }, 1800);
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <SafeAreaView edges={['top']}>
        <ScreenHeader title="Deschedule ride" onBack={() => router.back()} />
      </SafeAreaView>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        <View style={styles.noticeCard}>
          <Ionicons name="alert-circle" size={22} color={Colors.danger} />
          <Text style={styles.noticeText}>
            Descheduling this ride incurs a cancellation fee. Send the exact
            amount below to release your booking.
          </Text>
        </View>

        <View style={styles.feeBlock}>
          <Text style={styles.feeLabel}>Cancellation fee</Text>
          <Text style={styles.feeValue}>{formatNaira(fee)}</Text>
        </View>

        <View style={styles.timerRow}>
          <Ionicons name="time-outline" size={18} color={Colors.primary} />
          <Text style={styles.timerText}>
            {secondsLeft > 0 ? (
              <>
                Pay within <Text style={styles.timerStrong}>{formatCountdown(secondsLeft)}</Text>
              </>
            ) : (
              'Payment window expired — please go back and try again'
            )}
          </Text>
        </View>

        <Text style={styles.sectionTitle}>Transfer to</Text>
        <View style={styles.bankCard}>
          <DetailRow label="Bank" value={PAYMENT_DETAILS.bank} />
          <View style={styles.divider} />
          <DetailRow label="Account name" value={PAYMENT_DETAILS.accountName} />
          <View style={styles.divider} />
          <DetailRow label="Account number" value={PAYMENT_DETAILS.accountNumber} emphasized />
        </View>

        <View style={styles.hintRow}>
          <Ionicons name="information-circle-outline" size={16} color={Colors.mutedText} />
          <Text style={styles.hintText}>
            Use your registered name as the transfer reference so we can match
            your payment.
          </Text>
        </View>

        <Pressable
          style={[styles.paidBtn, secondsLeft <= 0 && styles.paidBtnDisabled]}
          onPress={handlePaid}
          disabled={secondsLeft <= 0 || processing}>
          <Text style={styles.paidBtnText}>I have paid</Text>
        </Pressable>
      </ScrollView>

      <Modal visible={processing} transparent animationType="fade">
        <View style={styles.spinnerBackdrop}>
          <View style={styles.spinnerCard}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.spinnerText}>Confirming your payment…</Text>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function DetailRow({
  label,
  value,
  emphasized,
}: {
  label: string;
  value: string;
  emphasized?: boolean;
}) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={[styles.detailValue, emphasized && styles.detailValueEmphasized]} numberOfLines={1}>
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
  scroll: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxl,
    gap: Spacing.lg,
  },
  noticeCard: {
    flexDirection: 'row',
    gap: Spacing.sm,
    padding: Spacing.lg,
    borderRadius: Radius.md,
    backgroundColor: '#FDECEC',
  },
  noticeText: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.black,
  },
  feeBlock: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: Spacing.sm,
  },
  feeLabel: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.mutedText,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  feeValue: {
    fontFamily: Fonts.extraBold,
    fontSize: 40,
    color: Colors.primary,
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  timerText: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.mutedText,
  },
  timerStrong: {
    fontFamily: Fonts.bold,
    color: Colors.black,
  },
  sectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: Colors.darkGray,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  bankCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    paddingHorizontal: Spacing.lg,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
  },
  detailLabel: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.mutedText,
  },
  detailValue: {
    flexShrink: 1,
    textAlign: 'right',
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  detailValueEmphasized: {
    fontSize: 18,
    color: Colors.primary,
    letterSpacing: 1,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.lightGray,
  },
  hintRow: {
    flexDirection: 'row',
    gap: 6,
  },
  hintText: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 18,
    color: Colors.mutedText,
  },
  paidBtn: {
    marginTop: Spacing.sm,
    height: 54,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paidBtnDisabled: {
    backgroundColor: '#ccc',
  },
  paidBtnText: {
    fontFamily: Fonts.extraBold,
    fontSize: 16,
    color: Colors.white,
  },
  spinnerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinnerCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.xxl,
    alignItems: 'center',
    gap: Spacing.md,
  },
  spinnerText: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
  },
});
