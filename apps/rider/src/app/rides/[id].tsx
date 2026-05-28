import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TabsHeader } from '@/components/shared/tabs-header';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { RIDE_HISTORY } from '@/data/ride-history';

function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`;
}

export default function RideDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const ride = RIDE_HISTORY.find((r) => r.id === id);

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
        showsVerticalScrollIndicator={false}>
        <View style={styles.driverCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarInitial}>{ride.driverInitial ?? '?'}</Text>
          </View>
          <View style={styles.driverInfo}>
            <View style={styles.nameRow}>
              <Text style={styles.driverName} numberOfLines={1}>
                {ride.driverName ?? 'Unassigned'}
              </Text>
              {ride.driverVerified ? (
                <Ionicons name="checkmark-circle" size={16} color={Colors.primary} />
              ) : null}
            </View>
            {ride.rating != null ? (
              <View style={styles.ratingRow}>
                <Ionicons name="star" size={14} color={Colors.primary} />
                <Text style={styles.ratingText}>
                  {ride.rating.toFixed(1)}
                  {ride.carModel ? ` • ${ride.carModel}` : ''}
                </Text>
              </View>
            ) : null}
            <Text style={styles.dateText}>{ride.dateLabel}</Text>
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
                <Text style={styles.routeValue}>{ride.destination}</Text>
              </View>
            </View>
          </View>
        </View>

        {ride.payment ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Payment summary</Text>
            <View style={styles.paymentCard}>
              <PaymentRow label="Base fare" value={formatNaira(ride.payment.baseFare)} />
              {ride.payment.discount ? (
                <PaymentRow
                  label={ride.payment.discount.label}
                  value={`-${formatNaira(ride.payment.discount.amount)}`}
                  valueTone="discount"
                />
              ) : null}
              {ride.payment.fees?.map((fee) => (
                <PaymentRow
                  key={fee.label}
                  label={fee.label}
                  value={formatNaira(fee.amount)}
                />
              ))}
              <View style={styles.paymentDivider} />
              <PaymentRow
                label="Total"
                value={formatNaira(ride.payment.total)}
                emphasis
              />
              <View style={styles.methodRow}>
                <View style={styles.methodIconWrap}>
                  <Ionicons name={ride.payment.method.icon} size={16} color={Colors.primary} />
                </View>
                <Text style={styles.methodText}>{ride.payment.method.label}</Text>
              </View>
            </View>
          </View>
        ) : null}

        <View style={styles.actions}>
          <PrimaryButton
            label="Rebook this ride"
            onPress={() => {
              /* TODO: prefill booking flow with this ride's pickup/destination */
            }}
            trailingIcon={<Ionicons name="repeat" size={18} color={Colors.white} />}
          />
          <Pressable
            onPress={() => {
              /* TODO: open ride-specific help (pass ride.id to support) */
            }}
            hitSlop={6}
            style={styles.helpLink}>
            <Ionicons name="help-buoy-outline" size={16} color={Colors.primary} />
            <Text style={styles.helpLinkText}>Get help with this ride</Text>
          </Pressable>
        </View>
      </ScrollView>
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
    color: Colors.primary,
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
});
