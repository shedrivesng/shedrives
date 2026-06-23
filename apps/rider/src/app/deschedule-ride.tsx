import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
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

import { initializeDescheduleFee, verifyDescheduleFee } from '@shedrives/api';
import { ScreenHeader } from '@shedrives/ui/components/shared/screen-header';
import { useToast } from '@shedrives/ui/components/shared/toast';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

import { formatNaira } from '@/data/scheduled-rides';

export default function DescheduleRideScreen() {
  const toast = useToast();
  const { id, price } = useLocalSearchParams<{ id?: string; price?: string }>();

  // Preview the fee (20% of the trip fare). The real charge is priced server-side
  // by the `ride-fee` function using the same formula, so the two always agree.
  const fee = Math.max(0, Math.round((Number(price) || 0) * 0.2));

  const [processing, setProcessing] = useState(false);

  const handlePay = async () => {
    if (!id || processing) return;
    setProcessing(true);
    try {
      // 1. Start a bank-only Paystack checkout (priced server-side).
      const callbackUrl = Linking.createURL('paystack-callback');
      const { authorizationUrl, reference } = await initializeDescheduleFee(id, callbackUrl);

      // 2. Open Paystack's hosted checkout. Paystack can't redirect back to our
      //    custom scheme, so the sheet won't auto-close — we ignore the result
      //    type and always try to confirm afterwards.
      await WebBrowser.openAuthSessionAsync(authorizationUrl, callbackUrl);

      // 3. Confirm the charge. Bank transfers can take a moment to land, so we
      //    poll a few times before giving up (the webhook is the final backstop).
      let result = await verifyDescheduleFee(reference).catch(() => null);
      for (let i = 0; (!result || result.status !== 'success') && i < 3; i++) {
        await new Promise((r) => setTimeout(r, 1500));
        result = await verifyDescheduleFee(reference).catch(() => null);
      }

      if (result?.status === 'success') {
        toast.show({ message: 'Ride descheduled', tone: 'success' });
        router.replace('/(tabs)/home');
      } else {
        // Payment initiated but not yet confirmed — the webhook will drop the
        // ride once the bank transfer clears.
        toast.show({
          message:
            'Payment not confirmed yet. Your ride will be removed automatically once the bank transfer clears.',
          tone: 'info',
        });
        router.back();
      }
    } catch (e) {
      toast.show({
        message: e instanceof Error ? e.message : 'Could not start payment. Please try again.',
        tone: 'error',
      });
    } finally {
      setProcessing(false);
    }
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
            Descheduling this ride incurs a cancellation fee. Pay the fee below to
            release your booking.
          </Text>
        </View>

        <View style={styles.feeBlock}>
          <Text style={styles.feeLabel}>Cancellation fee</Text>
          <Text style={styles.feeValue}>{formatNaira(fee)}</Text>
        </View>
        <Pressable
          style={[styles.methodCard, (processing || fee <= 0) && styles.payBtnDisabled]}
          onPress={handlePay}
          disabled={processing || fee <= 0}>
          <Ionicons name="lock-closed" size={16} color={Colors.primary} />
          <Text style={styles.payBtnText}>Pay {formatNaira(fee)} & deschedule</Text>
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
  methodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
  },
  methodTextWrap: {
    flex: 1,
    gap: 2,
  },
  methodTitle: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  methodSubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 18,
    color: Colors.mutedText,
  },
  payBtn: {
    marginTop: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    height: 54,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
  },
  payBtnDisabled: {
    backgroundColor: '#ccc',
  },
  payBtnText: {
    fontFamily: Fonts.extraBold,
    fontSize: 16,
    color: Colors.primary,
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
