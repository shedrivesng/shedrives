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

import { cancelRide } from '@shedrives/api';
import { ScreenHeader } from '@shedrives/ui/components/shared/screen-header';
import { useToast } from '@shedrives/ui/components/shared/toast';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

type CancellationReason =
  | 'wait-too-long'
  | 'driver-not-moving'
  | 'wrong-pickup'
  | 'changed-plans'
  | 'booked-mistake'
  | 'other';

const CANCELLATION_REASONS: { id: CancellationReason; label: string }[] = [
  { id: 'wait-too-long', label: 'Wait time is too long' },
  { id: 'driver-not-moving', label: "Driver isn't moving toward me" },
  { id: 'wrong-pickup', label: 'Pickup location is wrong' },
  { id: 'changed-plans', label: 'My plans changed' },
  { id: 'booked-mistake', label: 'I booked by mistake' },
  { id: 'other', label: 'Other reason' },
];

export default function CancelRideSurvey() {
  const toast = useToast();
  const { rideId } = useLocalSearchParams<{ rideId?: string }>();
  const [selectedReason, setSelectedReason] = useState<CancellationReason | null>(null);
  const [otherReason, setOtherReason] = useState('');

  const handleCancel = useCallback(() => {
    const reason =
      selectedReason === 'other' ? otherReason.trim() : (selectedReason ?? undefined);
    if (rideId) cancelRide(rideId, reason || undefined).catch(() => {});
    router.replace('/(tabs)/home');
    toast.show({ message: 'Ride cancelled', tone: 'success' });
  }, [rideId, selectedReason, otherReason, toast]);

  const disabled =
    !selectedReason || (selectedReason === 'other' && !otherReason.trim());

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <SafeAreaView edges={['top']}>
        <ScreenHeader title="Cancel ride" onBack={() => router.back()} />
      </SafeAreaView>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Text style={styles.question}>Why are you cancelling?</Text>
            <Text style={styles.subtitle}>
              Your feedback helps us match you with the right driver next time.
            </Text>
          </View>

          <View style={styles.options}>
            {CANCELLATION_REASONS.map((reason) => (
              <Pressable
                key={reason.id}
                style={styles.optionRow}
                onPress={() => setSelectedReason(reason.id)}>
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
            {selectedReason === 'other' && (
              <View style={styles.otherReasonContainer}>
                <Text style={styles.otherReasonLabel}>Tell us more</Text>
                <TextInput
                  value={otherReason}
                  onChangeText={setOtherReason}
                  placeholder="Please tell us why you're cancelling..."
                  placeholderTextColor={Colors.mutedText}
                  multiline
                  textAlignVertical="top"
                  style={styles.otherReasonInput}
                />
              </View>
            )}
          </View>

          <View style={styles.buttonContainer}>
            <Pressable
              style={[styles.cancelBtn, disabled && styles.cancelBtnDisabled]}
              onPress={handleCancel}
              disabled={disabled}>
              <Text style={styles.cancelBtnText}>Cancel ride</Text>
            </Pressable>
          </View>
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
  otherReasonContainer: {
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  otherReasonLabel: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.black,
  },
  otherReasonInput: {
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
  buttonContainer: {
    gap: Spacing.md,
  },
  cancelBtn: {
    backgroundColor: Colors.danger,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnDisabled: {
    backgroundColor: '#ccc',
  },
  cancelBtnText: {
    fontFamily: Fonts.extraBold,
    fontSize: 16,
    color: Colors.white,
  },
});
