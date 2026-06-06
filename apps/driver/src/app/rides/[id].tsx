import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@shedrives/ui/components/shared/screen-header';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

import { recentTrips, type PaymentMethod } from '@/data/rides';

const AVATAR = require('@/assets/images/placeholder.webp');

function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`;
}

function methodMeta(method: PaymentMethod): {
  label: string;
  icon: 'cash-outline' | 'card-outline';
} {
  if (method === 'cash') return { label: 'Paid in cash', icon: 'cash-outline' };
  return { label: 'Paid via bank transfer', icon: 'card-outline' };
}

export default function RideDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const trip = recentTrips.find((t) => t.id === id);

  if (!trip) {
    return (
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <StatusBar style="dark" />
        <ScreenHeader title="Ride Details" onBack={() => router.back()} />
        <View style={styles.notFound}>
          <Ionicons name="alert-circle-outline" size={48} color={Colors.mutedText} />
          <Text style={styles.notFoundTitle}>Ride not found</Text>
          <Text style={styles.notFoundBody}>
            We couldn&apos;t find this ride in your history.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const method = methodMeta(trip.payment.method);

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <ScreenHeader title="Ride Details" onBack={() => router.back()} />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>

        {/* Customer */}
        <View style={styles.customerCard}>
          <View style={styles.avatarWrap}>
            <Image source={AVATAR} style={styles.avatar} contentFit="cover" />
            {trip.riderVerified ? (
              <View style={styles.verifiedBadge}>
                <Ionicons name="checkmark" size={11} color={Colors.white} />
              </View>
            ) : null}
          </View>
          <View style={styles.customerInfo}>
            <Text style={styles.customerName}>{trip.riderName}</Text>
            <View style={styles.ratingRow}>
              <Ionicons name="star" size={13} color="#f5a623" />
              <Text style={styles.ratingText}>{trip.rating.toFixed(1)}</Text>
            </View>
            <Text style={styles.dateText}>{trip.dateLabel}</Text>
          </View>
        </View>

        {/* Route + ticked times */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Route</Text>
          <View style={styles.routeCard}>
            <View style={styles.timeline}>
              <View style={styles.dotPickup}>
                <View style={styles.dotInner} />
              </View>
              <View style={styles.connector} />
              <View style={styles.dotDrop}>
                <Ionicons name="location" size={12} color={Colors.white} />
              </View>
            </View>
            <View style={styles.routeText}>
              <View style={styles.routeBlock}>
                <View style={styles.routeRow}>
                  <Text style={styles.routeLabel}>PICKUP</Text>
                  <View style={styles.tickedRow}>
                    <Ionicons name="checkmark-circle" size={14} color={Colors.success} />
                    <Text style={styles.tickedTime}>{trip.pickedUpAt}</Text>
                  </View>
                </View>
                <Text style={styles.routeValue}>{trip.pickup}</Text>
              </View>
              <View style={styles.routeBlock}>
                <View style={styles.routeRow}>
                  <Text style={styles.routeLabel}>DROP OFF</Text>
                  <View style={styles.tickedRow}>
                    <Ionicons name="checkmark-circle" size={14} color={Colors.success} />
                    <Text style={styles.tickedTime}>{trip.droppedOffAt}</Text>
                  </View>
                </View>
                <Text style={styles.routeValue}>{trip.dropoff}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Ionicons name="time-outline" size={18} color={Colors.primary} />
            <View style={styles.statText}>
              <Text style={styles.statLabel}>Duration</Text>
              <Text style={styles.statValue}>{trip.durationMin} min</Text>
            </View>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="navigate-outline" size={18} color={Colors.primary} />
            <View style={styles.statText}>
              <Text style={styles.statLabel}>Distance</Text>
              <Text style={styles.statValue}>{trip.distanceMiles} miles</Text>
            </View>
          </View>
        </View>

        {/* Payment breakdown */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Payment Breakdown</Text>
          <View style={styles.paymentCard}>
            <PaymentRow label="Base fare" value={formatNaira(trip.payment.baseFare)} />
            <PaymentRow
              label="Distance charge"
              value={formatNaira(trip.payment.distanceCharge)}
            />
            <PaymentRow label="Service fee" value={formatNaira(trip.payment.serviceFee)} />
            <View style={styles.paymentDivider} />
            <PaymentRow
              label="You earned"
              value={formatNaira(trip.payment.total)}
              emphasis
            />
            <View style={styles.methodRow}>
              <View style={styles.methodIconWrap}>
                <Ionicons name={method.icon} size={16} color={Colors.primary} />
              </View>
              <Text style={styles.methodText}>{method.label}</Text>
            </View>
          </View>
        </View>

        {/* Help */}
        <Pressable
          onPress={() => { /* TODO: open help for this ride */ }}
          hitSlop={6}
          style={styles.helpLink}>
          <Ionicons name="help-buoy-outline" size={16} color={Colors.primary} />
          <Text style={styles.helpLinkText}>Get help with this ride</Text>
        </Pressable>

        {/* Report */}
        <Pressable
          onPress={() =>
            router.push({
              pathname: '/report-rider',
              params: { riderName: trip.riderName },
            })
          }
          style={({ pressed }) => [styles.reportBtn, pressed && styles.reportBtnPressed]}>
          <Ionicons name="flag-outline" size={16} color={Colors.danger} />
          <Text style={styles.reportText}>Report this rider</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

type PaymentRowProps = {
  label: string;
  value: string;
  emphasis?: boolean;
};

function PaymentRow({ label, value, emphasis = false }: PaymentRowProps) {
  return (
    <View style={styles.paymentRow}>
      <Text style={[styles.paymentLabel, emphasis && styles.paymentLabelEmphasis]}>
        {label}
      </Text>
      <Text style={[styles.paymentValue, emphasis && styles.paymentValueEmphasis]}>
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

  // Customer card
  customerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.lg,
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.lg,
  },
  avatarWrap: {
    width: 56,
    height: 56,
    position: 'relative',
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  verifiedBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.white,
  },
  customerInfo: {
    flex: 1,
    gap: 2,
  },
  customerName: {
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

  // Section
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

  // Route timeline
  routeCard: {
    flexDirection: 'row',
    padding: Spacing.lg,
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#f0e6eb',
    gap: Spacing.md,
  },
  timeline: {
    alignItems: 'center',
    paddingTop: 4,
  },
  dotPickup: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotInner: {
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
  dotDrop: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  routeText: {
    flex: 1,
    gap: Spacing.lg,
  },
  routeBlock: {
    gap: 4,
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  routeLabel: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    color: Colors.mutedText,
    letterSpacing: 0.5,
  },
  tickedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tickedTime: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    color: Colors.success,
  },
  routeValue: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.black,
    lineHeight: 20,
  },

  // Stats
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  statCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.lg,
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.md,
  },
  statText: {
    gap: 2,
  },
  statLabel: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    color: Colors.mutedText,
  },
  statValue: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },

  // Payment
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
    fontSize: 18,
    color: Colors.primary,
  },
  paymentDivider: {
    height: 1,
    backgroundColor: '#f0e6eb',
    marginVertical: 2,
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
  reportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#f3d6da',
    backgroundColor: '#FDECEC',
  },
  reportBtnPressed: {
    opacity: 0.8,
  },
  reportText: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.danger,
  },
});
