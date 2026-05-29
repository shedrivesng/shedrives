import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@shedrives/ui/components/auth/app-header';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

import {
  currentSubscription,
  plans,
  type SubscriptionPlan,
} from '@/data/subscriptions';

function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`;
}

function intervalLabel(interval: 'monthly' | 'yearly'): string {
  return interval === 'monthly' ? 'month' : 'year';
}

export default function SubscriptionsScreen() {
  const [selectedId, setSelectedId] = useState<SubscriptionPlan['id']>(
    currentSubscription.planId
  );

  const currentPlan = plans.find((p) => p.id === currentSubscription.planId) ?? null;
  const selectedPlan = plans.find((p) => p.id === selectedId);
  const isActive = currentSubscription.status === 'active';
  const isSwitching = isActive && selectedId !== currentSubscription.planId;

  const handleSelect = (id: SubscriptionPlan['id']) => {
    Haptics.selectionAsync();
    setSelectedId(id);
  };

  const handlePrimaryAction = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    // TODO: open payment flow (subscribe or switch)
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <AppHeader showBack onBack={() => router.back()} />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        <View style={styles.headingBlock}>
          <Text style={styles.title}>Subscription</Text>
          <Text style={styles.subtitle}>
            Your subscription gives you full access to SheDrives. You keep 100% of your
            ride earnings.
          </Text>
        </View>

        {isActive && currentPlan ? (
          <View style={styles.currentCard}>
            <View style={styles.currentStatusRow}>
              <View style={styles.statusDot} />
              <Text style={styles.statusActive}>Active</Text>
            </View>
            <Text style={styles.currentPlanName}>{currentPlan.name} Plan</Text>
            <Text style={styles.currentRenewal}>
              Next renewal on {currentSubscription.nextRenewalDate}
            </Text>
            <Text style={styles.currentPrice}>
              {formatNaira(currentPlan.price)} / {intervalLabel(currentPlan.interval)}
            </Text>
          </View>
        ) : null}

        <Text style={styles.sectionTitle}>
          {isActive ? 'Switch plan' : 'Choose a plan'}
        </Text>

        <View style={styles.planList}>
          {plans.map((plan) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              selected={selectedId === plan.id}
              isCurrent={isActive && plan.id === currentSubscription.planId}
              onSelect={() => handleSelect(plan.id)}
            />
          ))}
        </View>

        {!isActive ? (
          <PrimaryButton
            label={`Subscribe — ${formatNaira(selectedPlan?.price ?? 0)} / ${intervalLabel(selectedPlan?.interval ?? 'monthly')}`}
            onPress={handlePrimaryAction}
          />
        ) : isSwitching && selectedPlan ? (
          <PrimaryButton
            label={`Switch to ${selectedPlan.name}`}
            onPress={handlePrimaryAction}
          />
        ) : null}

        {isActive ? (
          <View style={styles.manageList}>
            <ManageRow
              icon="card-outline"
              label="Manage payment method"
              onPress={() => { /* TODO */ }}
            />
            <ManageRow
              icon="receipt-outline"
              label="Billing history"
              onPress={() => { /* TODO */ }}
            />
            <ManageRow
              icon="close-circle-outline"
              label="Cancel subscription"
              danger
              onPress={() => { /* TODO */ }}
            />
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

type PlanCardProps = {
  plan: SubscriptionPlan;
  selected: boolean;
  isCurrent: boolean;
  onSelect: () => void;
};

function PlanCard({ plan, selected, isCurrent, onSelect }: PlanCardProps) {
  return (
    <Pressable
      onPress={onSelect}
      style={[styles.planCard, selected && styles.planCardSelected]}>
      <View style={styles.planHeader}>
        <View style={styles.planHeaderLeft}>
          <View style={[styles.radio, selected && styles.radioSelected]}>
            {selected ? <View style={styles.radioInner} /> : null}
          </View>
          <Text style={styles.planName}>{plan.name}</Text>
          {isCurrent ? (
            <View style={styles.currentBadge}>
              <Text style={styles.currentBadgeText}>CURRENT</Text>
            </View>
          ) : null}
        </View>
        {plan.popular ? (
          <View style={styles.popularBadge}>
            <Text style={styles.popularBadgeText}>BEST VALUE</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.planPricing}>
        <Text style={styles.planPrice}>{formatNaira(plan.price)}</Text>
        <Text style={styles.planInterval}> / {intervalLabel(plan.interval)}</Text>
      </View>

      {plan.monthlyEquivalent ? (
        <Text style={styles.planSubprice}>
          That&apos;s {formatNaira(plan.monthlyEquivalent)} / month
        </Text>
      ) : null}

      {plan.savingsLabel ? (
        <Text style={styles.planSavings}>{plan.savingsLabel}</Text>
      ) : null}

      <View style={styles.planFeatures}>
        {plan.features.map((feature, i) => (
          <View key={i} style={styles.featureRow}>
            <Ionicons name="checkmark-circle" size={15} color={Colors.primary} />
            <Text style={styles.featureText}>{feature}</Text>
          </View>
        ))}
      </View>
    </Pressable>
  );
}

type ManageRowProps = {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  danger?: boolean;
  onPress: () => void;
};

function ManageRow({ icon, label, danger, onPress }: ManageRowProps) {
  return (
    <Pressable style={styles.manageRow} onPress={onPress}>
      <View style={styles.manageIcon}>
        <Ionicons name={icon} size={18} color={danger ? Colors.danger : Colors.primary} />
      </View>
      <Text style={[styles.manageLabel, danger && { color: Colors.danger }]}>
        {label}
      </Text>
      <Ionicons name="chevron-forward" size={16} color={Colors.mutedText} />
    </Pressable>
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
    gap: Spacing.lg,
  },
  headingBlock: {
    gap: Spacing.sm,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 28,
    color: Colors.black,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: Colors.mutedText,
  },

  // Current subscription card
  currentCard: {
    backgroundColor: Colors.primaryDark,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    gap: 4,
    overflow: 'hidden',
  },
  currentStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: Spacing.sm,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#3dd87a',
  },
  statusActive: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    color: Colors.white,
    letterSpacing: 0.5,
  },
  currentPlanName: {
    fontFamily: Fonts.extraBold,
    fontSize: 22,
    color: Colors.white,
  },
  currentRenewal: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: 'rgba(255,255,255,0.7)',
    marginBottom: Spacing.sm,
  },
  currentPrice: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.white,
  },

  // Section
  sectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.black,
    marginTop: Spacing.sm,
  },
  planList: {
    gap: Spacing.md,
  },

  // Plan card
  planCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: '#f0e6eb',
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  planCardSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.pillBackground,
  },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  planHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: Colors.inputBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: Colors.primary,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primary,
  },
  planName: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.black,
  },
  currentBadge: {
    backgroundColor: '#1f1b1d',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  currentBadgeText: {
    fontFamily: Fonts.bold,
    fontSize: 9,
    color: Colors.white,
    letterSpacing: 0.6,
  },
  popularBadge: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  popularBadgeText: {
    fontFamily: Fonts.bold,
    fontSize: 9,
    color: Colors.white,
    letterSpacing: 0.6,
  },
  planPricing: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 2,
  },
  planPrice: {
    fontFamily: Fonts.extraBold,
    fontSize: 28,
    color: Colors.black,
  },
  planInterval: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.mutedText,
  },
  planSubprice: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
  },
  planSavings: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    color: Colors.primary,
    marginTop: 2,
  },
  planFeatures: {
    gap: 6,
    marginTop: Spacing.sm,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  featureText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.darkGray,
  },

  // Manage list
  manageList: {
    marginTop: Spacing.md,
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: '#f0e6eb',
    overflow: 'hidden',
  },
  manageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#f4ecf0',
  },
  manageIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  manageLabel: {
    flex: 1,
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
  },
});
