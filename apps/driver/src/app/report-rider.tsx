import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { reportRider } from '@shedrives/api';
import { ScreenHeader } from '@shedrives/ui/components/shared/screen-header';
import { useToast } from '@shedrives/ui/components/shared/toast';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

type ReportReason =
  | 'unsafe'
  | 'harassment'
  | 'no-show'
  | 'damage'
  | 'payment'
  | 'other';

const REPORT_REASONS: { id: ReportReason; label: string }[] = [
  { id: 'unsafe', label: 'Unsafe or reckless behaviour' },
  { id: 'harassment', label: 'Harassment or inappropriate conduct' },
  { id: 'no-show', label: 'Rider did not show up' },
  { id: 'damage', label: 'Damage to my vehicle' },
  { id: 'payment', label: 'Payment issue' },
  { id: 'other', label: 'Other' },
];

export default function ReportRiderScreen() {
  const toast = useToast();
  const { riderName, rideId, riderId } = useLocalSearchParams<{
    riderName?: string;
    rideId?: string;
    riderId?: string;
  }>();
  const [selectedReason, setSelectedReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const disabled =
    submitting || !selectedReason || (selectedReason === 'other' && !details.trim());

  const submit = useCallback(async () => {
    if (!selectedReason) return;
    setSubmitting(true);
    // Use the human-readable label as the stored reason (the picked option's
    // text), keeping the raw note separate in `details`.
    const reasonLabel =
      REPORT_REASONS.find((r) => r.id === selectedReason)?.label ?? selectedReason;
    try {
      await reportRider({
        rideId: rideId || null,
        riderId: riderId || null,
        riderName: riderName ?? null,
        reason: reasonLabel,
        details,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
      toast.show({
        message: 'Report submitted. Our team will review it.',
        tone: 'success',
      });
    } catch (e) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      toast.show({
        message: e instanceof Error ? e.message : 'Could not submit report.',
        tone: 'error',
      });
      setSubmitting(false);
    }
  }, [selectedReason, details, rideId, riderId, riderName, toast]);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <SafeAreaView edges={['top']}>
        <ScreenHeader title="Report rider" onBack={() => router.back()} />
      </SafeAreaView>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Text style={styles.question}>
              What happened{riderName ? ` with ${riderName}` : ''}?
            </Text>
            <Text style={styles.subtitle}>
              Reports are confidential. We use them to keep drivers safe and
              take action on repeat offenders.
            </Text>
          </View>

          <View style={styles.options}>
            {REPORT_REASONS.map((reason) => (
              <Pressable
                key={reason.id}
                style={styles.optionRow}
                onPress={() => {
                  Haptics.selectionAsync();
                  setSelectedReason(reason.id);
                }}>
                <View
                  style={[
                    styles.radio,
                    selectedReason === reason.id && styles.radioSelected,
                  ]}>
                  {selectedReason === reason.id && <View style={styles.radioDot} />}
                </View>
                <Text style={styles.optionLabel}>{reason.label}</Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.detailsBlock}>
            <Text style={styles.detailsLabel}>
              Add details {selectedReason === 'other' ? '' : '(optional)'}
            </Text>
            <TextInput
              value={details}
              onChangeText={setDetails}
              placeholder="Describe what happened…"
              placeholderTextColor={Colors.mutedText}
              multiline
              textAlignVertical="top"
              style={styles.detailsInput}
            />
          </View>

          <Pressable
            style={[styles.submitBtn, disabled && styles.submitBtnDisabled]}
            onPress={submit}
            disabled={disabled}>
            <Text style={styles.submitBtnText}>
              {submitting ? 'Submitting…' : 'Submit report'}
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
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
  scroll: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
    paddingTop: Spacing.md,
  },
  header: {
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  question: {
    fontFamily: Fonts.medium,
    fontSize: 20,
    color: Colors.black,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.mutedText,
  },
  options: {
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: '#f0e6eb',
    borderRadius: 12,
    backgroundColor: Colors.white,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.mutedText,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: Colors.primary,
  },
  radioDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
  },
  optionLabel: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.black,
  },
  detailsBlock: {
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  detailsLabel: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.black,
  },
  detailsInput: {
    minHeight: 120,
    borderWidth: 1,
    borderColor: '#f0e6eb',
    borderRadius: 12,
    padding: Spacing.md,
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.black,
    backgroundColor: Colors.white,
  },
  submitBtn: {
    backgroundColor: Colors.danger,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnDisabled: {
    backgroundColor: '#ccc',
  },
  submitBtnText: {
    fontFamily: Fonts.extraBold,
    fontSize: 16,
    color: Colors.white,
  },
});
