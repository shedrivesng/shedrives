import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { createComplaint, getRide, type Ride as DbRide } from '@shedrives/api';
import { TabsHeader } from '@/components/shared/tabs-header';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { usePullRefresh } from '@shedrives/ui/lib/use-pull-refresh';

function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`;
}

function formatDateLabel(iso: string): string {
  return new Date(iso).toLocaleString('en-NG', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function RideDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [ride, setRide] = useState<DbRide | null>(null);
  const [loading, setLoading] = useState(true);

  const [helpOpen, setHelpOpen] = useState(false);
  const [complaint, setComplaint] = useState('');
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await getRide(id);
      setRide(r);
    } catch {
      // keep current ride
    }
  }, [id]);

  useEffect(() => {
    let active = true;
    load().finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [load]);

  const { refreshing, onRefresh } = usePullRefresh(load);

  const rebook = () => {
    if (!ride) return;
    router.push({
      pathname: '/booking',
      params: {
        destLabel: ride.dropoff ?? '',
        destAddress: ride.dropoff ?? '',
        ...(ride.dropoff_lat != null && ride.dropoff_lng != null
          ? { destLat: String(ride.dropoff_lat), destLng: String(ride.dropoff_lng) }
          : {}),
      },
    } as Href);
  };

  const sendComplaint = async () => {
    if (!ride || complaint.trim().length < 5 || sending) return;
    setSending(true);
    try {
      await createComplaint({
        rideId: ride.id,
        driverId: ride.driver_id,
        message: complaint.trim(),
      });
      setHelpOpen(false);
      setComplaint('');
      Alert.alert('Thank you', 'Your message has been sent to the SheDrives team.');
    } catch (e) {
      Alert.alert('Could not send', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.root} edges={['top']}>
        <StatusBar style="dark" />
        <TabsHeader title="Ride Details" showBack showSos={false} onBack={() => router.back()} />
        <View style={styles.notFound}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!ride) {
    return (
      <SafeAreaView style={styles.root} edges={['top']}>
        <StatusBar style="dark" />
        <TabsHeader
          title="Ride Details"
          showBack
          showSos={false}
          onBack={() => router.back()}
        />
        <View style={styles.notFound}>
          <Ionicons name="alert-circle-outline" size={48} color={Colors.mutedText} />
          <Text style={styles.notFoundTitle}>Ride not found</Text>
          <Text style={styles.notFoundBody}>
            We couldn't find this ride in your history. It may have been removed.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <StatusBar style="dark" />
      <TabsHeader
        title="Ride Details"
        showBack
        showSos={false}
        onBack={() => router.back()}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }>
        <View style={styles.driverCard}>
          {ride.driver_avatar_url ? (
            <Image source={{ uri: ride.driver_avatar_url }} style={styles.avatar} contentFit="cover" />
          ) : (
            <View style={styles.avatar}>
              <Text style={styles.avatarInitial}>
                {(ride.driver_name ?? '?').charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          <View style={styles.driverInfo}>
            <View style={styles.nameRow}>
              <Text style={styles.driverName} numberOfLines={1}>
                {ride.driver_name ?? 'Unassigned'}
              </Text>
              {ride.driver_name ? (
                <Ionicons name="checkmark-circle" size={16} color={Colors.primary} />
              ) : null}
            </View>
            {ride.car_model ? (
              <View style={styles.ratingRow}>
                <Ionicons name="car-outline" size={14} color={Colors.primary} />
                <Text style={styles.ratingText}>{ride.car_model}</Text>
              </View>
            ) : null}
            <Text style={styles.dateText}>{formatDateLabel(ride.created_at)}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Route</Text>
          <View style={styles.routeCard}>
            <View style={styles.routeLine}>
              <View style={styles.pickupDot}>
                <View style={styles.pickupDotInner} />
              </View>
              <View style={styles.connector} />
              <Ionicons name="location" size={18} color={Colors.primary} />
            </View>
            <View style={styles.routeText}>
              <View style={styles.routeBlock}>
                <Text style={styles.routeLabel}>Pickup</Text>
                <Text style={styles.routeValue}>{ride.pickup}</Text>
              </View>
              <View style={styles.routeBlock}>
                <Text style={styles.routeLabel}>Drop-off</Text>
                <Text style={styles.routeValue}>{ride.dropoff}</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Fare</Text>
          <View style={styles.paymentCard}>
            {ride.status === 'cancelled' ? (
              <PaymentRow label="Status" value="Cancelled" />
            ) : (
              <>
                {ride.duration_min != null ? (
                  <PaymentRow label="Trip time" value={`${ride.duration_min} mins`} />
                ) : null}
                {ride.distance_km != null ? (
                  <PaymentRow label="Distance" value={`${ride.distance_km} km`} />
                ) : null}
                <View style={styles.paymentDivider} />
                <PaymentRow label="Total fare" value={formatNaira(ride.fare)} emphasis />
                <View style={styles.methodRow}>
                  <View style={styles.methodIconWrap}>
                    <Ionicons name="cash-outline" size={16} color={Colors.primary} />
                  </View>
                  <Text style={styles.methodText}>Paid directly to your driver</Text>
                </View>
              </>
            )}
          </View>
        </View>

        <View style={styles.actions}>
          <PrimaryButton
            label="Rebook this ride"
            onPress={rebook}
            trailingIcon={<Ionicons name="repeat" size={18} color={Colors.white} />}
          />
          <Pressable onPress={() => setHelpOpen(true)} hitSlop={6} style={styles.helpLink}>
            <Ionicons name="help-buoy-outline" size={16} color={Colors.primary} />
            <Text style={styles.helpLinkText}>Get help with this ride</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Get-help complaint sheet. */}
      <Modal visible={helpOpen} transparent animationType="slide" onRequestClose={() => setHelpOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.sheetAvoider}>
          <Pressable style={styles.sheetBackdrop} onPress={() => setHelpOpen(false)}>
            <Pressable style={styles.sheet} onPress={() => {}}>
              <View style={styles.sheetHandle} />
              <Text style={styles.sheetTitle}>Get help with this ride</Text>
              <Text style={styles.sheetSubtitle}>
                Tell us what went wrong and the SheDrives team will look into it.
              </Text>
              <TextInput
                value={complaint}
                onChangeText={setComplaint}
                placeholder="Describe the issue…"
                placeholderTextColor={Colors.mutedText}
                style={styles.complaintInput}
                multiline
                autoFocus
              />
              <PrimaryButton
                label={sending ? 'Sending…' : 'Send message'}
                onPress={sendComplaint}
                disabled={complaint.trim().length < 5 || sending}
              />
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

type PaymentRowProps = {
  label: string;
  value: string;
  valueTone?: 'default' | 'discount';
  emphasis?: boolean;
};

function PaymentRow({ label, value, valueTone = 'default', emphasis = false }: PaymentRowProps) {
  return (
    <View style={styles.paymentRow}>
      <Text style={[styles.paymentLabel, emphasis && styles.paymentLabelEmphasis]}>{label}</Text>
      <Text
        style={[
          styles.paymentValue,
          emphasis && styles.paymentValueEmphasis,
          valueTone === 'discount' && styles.paymentValueDiscount,
        ]}>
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
    paddingBottom: Spacing.xxl,
    gap: Spacing.xl,
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    gap: Spacing.sm,
  },
  notFoundTitle: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.black,
    marginTop: Spacing.md,
  },
  notFoundBody: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.mutedText,
    textAlign: 'center',
  },
  driverCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
    padding: Spacing.lg,
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.lg,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  avatarInitial: {
    fontFamily: Fonts.extraBold,
    fontSize: 22,
    color: Colors.primary,
  },
  driverInfo: {
    flex: 1,
    gap: 4,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  driverName: {
    fontFamily: Fonts.bold,
    fontSize: 17,
    color: Colors.black,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.mutedText,
  },
  dateText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
    marginTop: 2,
  },
  section: {
    gap: Spacing.md,
  },
  sectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: Colors.darkGray,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  routeCard: {
    flexDirection: 'row',
    padding: Spacing.lg,
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#f0e6eb',
    gap: Spacing.md,
  },
  routeLine: {
    alignItems: 'center',
    paddingTop: 2,
  },
  pickupDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickupDotInner: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.primary,
  },
  connector: {
    width: 2,
    flex: 1,
    backgroundColor: Colors.inputBorder,
    marginVertical: 6,
  },
  routeText: {
    flex: 1,
    gap: Spacing.lg,
  },
  routeBlock: {
    gap: 2,
  },
  routeLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
    color: Colors.mutedText,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  routeValue: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.black,
    lineHeight: 20,
  },
  paymentCard: {
    padding: Spacing.lg,
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#f0e6eb',
    gap: Spacing.md,
  },
  paymentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  paymentLabel: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.mutedText,
  },
  paymentLabelEmphasis: {
    fontFamily: Fonts.bold,
    color: Colors.black,
    fontSize: 15,
  },
  paymentValue: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
  },
  paymentValueEmphasis: {
    fontFamily: Fonts.extraBold,
    fontSize: 17,
    color: Colors.primary,
  },
  paymentValueDiscount: {
    color: Colors.success,
  },
  paymentDivider: {
    height: 1,
    backgroundColor: '#f0e6eb',
    marginVertical: Spacing.xs,
  },
  methodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: '#f0e6eb',
  },
  methodIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  methodText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.mutedText,
  },
  actions: {
    gap: Spacing.lg,
    paddingTop: Spacing.sm,
  },
  helpLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  helpLinkText: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.primary,
    textDecorationLine: 'underline',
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
    backgroundColor: Colors.inputBorder,
    marginBottom: Spacing.sm,
  },
  sheetTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 20,
    color: Colors.black,
  },
  sheetSubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.mutedText,
  },
  complaintInput: {
    minHeight: 96,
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
});
