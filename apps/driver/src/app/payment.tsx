import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@shedrives/ui/components/auth/app-header';
import { TextField } from '@shedrives/ui/components/auth/text-field';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

import { paymentSummary } from '@/data/payment';

function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function PaymentScreen() {
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');

  const canSave =
    bankName.trim().length >= 2 &&
    accountNumber.length === 10 &&
    accountName.trim().length >= 2;

  const handleSave = () => {
    // TODO: persist payout account
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <AppHeader showBack onBack={() => router.back()} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <Text style={styles.title}>Payment</Text>

          <View style={styles.profitCard}>
            <Text style={styles.profitLabel}>ESTIMATED PROFIT</Text>
            <Text style={styles.profitAmount}>
              {formatNaira(paymentSummary.estimatedProfit)}
            </Text>
            <Text style={styles.profitDetail}>
              Based on {paymentSummary.completedRides} completed rides. Riders
              pay you directly — SheDrives does not hold this money.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Payout Account</Text>
            <Text style={styles.sectionDesc}>
              Add your bank details so riders can transfer your fare after each
              ride.
            </Text>
          </View>

          <TextField
            label="Bank Name"
            value={bankName}
            onChangeText={setBankName}
            placeholder="e.g. GTBank"
            autoCapitalize="words"
          />
          <TextField
            label="Account Number"
            value={accountNumber}
            onChangeText={(t) => setAccountNumber(t.replace(/\D/g, '').slice(0, 10))}
            placeholder="0123456789"
            keyboardType="number-pad"
            maxLength={10}
          />
          <TextField
            label="Account Name"
            value={accountName}
            onChangeText={setAccountName}
            placeholder="Account holder name"
            autoCapitalize="words"
          />
        </ScrollView>

        <View style={styles.footer}>
          <PrimaryButton label="Save Account" onPress={handleSave} disabled={!canSave} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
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
  scroll: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xl,
    gap: Spacing.lg,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 28,
    color: Colors.black,
  },
  profitCard: {
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    gap: 6,
  },
  profitLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
    letterSpacing: 0.8,
    color: Colors.mutedText,
  },
  profitAmount: {
    fontFamily: Fonts.extraBold,
    fontSize: 32,
    color: Colors.primary,
  },
  profitDetail: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.mutedText,
    marginTop: 6,
  },
  section: {
    gap: 4,
    marginTop: Spacing.sm,
  },
  sectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.black,
  },
  sectionDesc: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.mutedText,
  },
  footer: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
  },
});
