import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@shedrives/ui/components/shared/screen-header';
import { useToast } from '@shedrives/ui/components/shared/toast';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { usePullRefresh } from '@shedrives/ui/lib/use-pull-refresh';

import {
  claimReferralBonus,
  displayStatus,
  formatJoined,
  formatNaira,
  getMyReferral,
  getReferralBonus,
  listMyReferrals,
  referralProgram,
  subscribedCount,
  type MyReferral,
  type ReferralBonus,
  type ReferredDriver,
} from '@/data/referrals';

const STEPS = [
  'Share your code with drivers you know.',
  'They sign up to drive and subscribe to a plan.',
  `Unlock bonus after ${referralProgram.required} subscribed referrals`,
];

// Visual treatment per referee status.
const STATUS_META = {
  subscribed: { label: 'Subscribed', color: Colors.success, bg: '#E7F6EC', icon: 'checkmark-circle' },
  approved: { label: 'Approved', color: Colors.primary, bg: Colors.pillBackground, icon: 'shield-checkmark' },
  pending: { label: 'Under review', color: Colors.mutedText, bg: Colors.lightGray, icon: 'time-outline' },
  rejected: { label: 'Rejected', color: Colors.danger, bg: '#FDECEC', icon: 'close-circle' },
} as const;

export default function ReferDriversScreen() {
  const toast = useToast();
  const [referral, setReferral] = useState<MyReferral | null>(null);
  const [drivers, setDrivers] = useState<ReferredDriver[]>([]);
  const [bonus, setBonus] = useState<ReferralBonus | null>(null);
  const [claiming, setClaiming] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [ref, list, b] = await Promise.all([
        getMyReferral(),
        listMyReferrals(),
        getReferralBonus(),
      ]);
      setReferral(ref);
      setDrivers(list);
      setBonus(b);
    } catch {
      /* leave empty; the screen renders its no-code / no-referrals states */
    }
  }, []);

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

  const done = subscribedCount(drivers);
  const goal = referralProgram.required;
  const progress = Math.min(1, done / goal);

  const copyCode = async () => {
    if (!referral) return;
    await Clipboard.setStringAsync(referral.code);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    toast.show({ message: 'Referral code copied', tone: 'success' });
  };

  const shareInvite = () => {
    if (!referral) return;
    Share.share({
      message:
        `Drive with SheDrives and earn on your own schedule. ` +
        `Use my code ${referral.code} when you sign up: ${referral.inviteLink}`,
    });
  };

  // Record the earned bonus. The 'earned' row is the super admin's payout
  // notification; they pay the driver out manually and mark it paid.
  const claimBonus = async () => {
    if (claiming || bonus) return;
    setClaiming(true);
    try {
      const claimed = await claimReferralBonus();
      setBonus(claimed);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      toast.show({ message: 'Bonus claimed! SheDrives will pay you out shortly.', tone: 'success' });
    } catch (e) {
      toast.show({
        message: e instanceof Error ? e.message : 'Could not claim your bonus. Please try again.',
        tone: 'error',
      });
    } finally {
      setClaiming(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <StatusBar style="dark" />
      <ScreenHeader title="Invite & Earn" onBack={() => router.back()} />

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
          }>
          {/* Hero */}
          <View style={styles.hero}>
            <View style={styles.heroIcon}>
              <Ionicons name="gift" size={28} color={Colors.primary} />
            </View>
            <Text style={styles.heroAmount}>{formatNaira(referralProgram.bonusAmount)}</Text>
            <Text style={styles.heroSubtitle}>
              Refer {goal} drivers who subscribe and earn a bonus.
            </Text>
          </View>

          {/* Progress */}
          <View style={styles.progressCard}>
            <View style={styles.progressTop}>
              <Text style={styles.progressLabel}>Your progress</Text>
              <Text style={styles.progressCount}>
                {done} of {goal}
              </Text>
            </View>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${progress * 100}%` }]} />
            </View>
            {bonus?.status === 'paid' ? (
              <View style={styles.bonusPaidRow}>
                <Ionicons name="checkmark-circle" size={15} color={Colors.success} />
                <Text style={[styles.progressHint, styles.bonusPaid]}>
                  Your {formatNaira(bonus.amount)} bonus has been paid out.
                </Text>
              </View>
            ) : bonus ? (
              <Text style={[styles.progressHint, styles.bonusEarned]}>
                Bonus claimed - SheDrives will pay {formatNaira(bonus.amount)} to your payout account
                shortly.
              </Text>
            ) : done >= goal ? (
              <Pressable
                style={({ pressed }) => [styles.claimBtn, pressed && styles.claimPressed]}
                onPress={claimBonus}
                disabled={claiming}>
                {claiming ? (
                  <ActivityIndicator size="small" color={Colors.white} />
                ) : (
                  <Text style={styles.claimLabel}>Claim your {formatNaira(referralProgram.bonusAmount)} bonus</Text>
                )}
              </Pressable>
            ) : (
              <Text style={styles.progressHint}>
                {`${goal - done} more subscribed ${goal - done === 1 ? 'referral' : 'referrals'} to go.`}
              </Text>
            )}
          </View>

          {/* How it works */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>How it works</Text>
            <View style={styles.stepsCard}>
              {STEPS.map((step, i) => (
                <View key={step} style={[styles.stepRow, i > 0 && styles.stepRowBorder]}>
                  <View style={styles.stepNum}>
                    <Text style={styles.stepNumText}>{i + 1}</Text>
                  </View>
                  <Text style={styles.stepText}>{step}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Referral code */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your referral code</Text>
            {referral ? (
              <View style={styles.codeCard}>
                <View style={styles.codeRow}>
                  <Text style={styles.codeText}>{referral.code}</Text>
                  <Pressable
                    onPress={copyCode}
                    hitSlop={8}
                    style={({ pressed }) => [styles.copyBtn, pressed && styles.pressed]}>
                    <Ionicons name="copy-outline" size={16} color={Colors.primary} />
                    <Text style={styles.copyText}>Copy</Text>
                  </Pressable>
                </View>
                <Pressable
                  onPress={shareInvite}
                  style={({ pressed }) => [styles.shareBtn, pressed && styles.pressed]}>
                  <Ionicons name="share-social-outline" size={18} color={Colors.white} />
                  <Text style={styles.shareText}>Share invite link</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.codeCard}>
                <Text style={styles.noCodeText}>
                  Your referral code will appear here once your driver account is set up.
                </Text>
              </View>
            )}
          </View>

          {/* Referred list */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>People you&apos;ve referred ({drivers.length})</Text>
            {drivers.length === 0 ? (
              <View style={styles.empty}>
                <View style={styles.emptyIcon}>
                  <Ionicons name="people-outline" size={28} color={Colors.mutedText} />
                </View>
                <Text style={styles.emptyTitle}>No referrals yet</Text>
                <Text style={styles.emptyBody}>
                  Share your code to start inviting drivers. They&apos;ll show up here once they
                  sign up.
                </Text>
              </View>
            ) : (
              <View style={styles.referList}>
                {drivers.map((driver) => (
                  <ReferredRow key={driver.id} driver={driver} />
                ))}
              </View>
            )}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function ReferredRow({ driver }: { driver: ReferredDriver }) {
  const meta = STATUS_META[displayStatus(driver)];
  return (
    <View style={styles.referRow}>
      <View style={styles.referAvatar}>
        <Text style={styles.referInitial}>{driver.fullName.charAt(0)}</Text>
      </View>
      <View style={styles.referInfo}>
        <Text style={styles.referName}>{driver.fullName}</Text>
        <Text style={styles.referJoined}>{formatJoined(driver.createdAt)}</Text>
      </View>
      <View style={[styles.statusPill, { backgroundColor: meta.bg }]}>
        <Ionicons name={meta.icon} size={13} color={meta.color} />
        <Text style={[styles.statusText, { color: meta.color }]}>{meta.label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  loadingBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
    gap: Spacing.xl,
  },
  hero: {
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.xl,
    borderRadius: Radius.xl,
    backgroundColor: Colors.pillBackground,
  },
  heroIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroAmount: {
    fontFamily: Fonts.extraBold,
    fontSize: 40,
    color: Colors.primary,
  },
  heroSubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.mutedText,
    textAlign: 'center',
  },
  progressCard: {
    gap: Spacing.sm,
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: '#f0e6eb',
  },
  progressTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
  },
  progressCount: {
    fontFamily: Fonts.extraBold,
    fontSize: 14,
    color: Colors.primary,
  },
  track: {
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.lightGray,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 5,
    backgroundColor: Colors.primary,
  },
  progressHint: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
  },
  bonusEarned: {
    fontFamily: Fonts.semiBold,
    color: Colors.primary,
  },
  bonusPaidRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  bonusPaid: {
    fontFamily: Fonts.semiBold,
    color: Colors.success,
  },
  claimBtn: {
    marginTop: Spacing.xs,
    backgroundColor: Colors.primary,
    borderRadius: Radius.lg,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  claimPressed: {
    opacity: 0.9,
  },
  claimLabel: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.white,
  },
  section: {
    gap: Spacing.md,
    marginTop: Spacing.md,
  },
  sectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: Colors.darkGray,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  stepsCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: '#f0e6eb',
    paddingHorizontal: Spacing.lg,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
  },
  stepRowBorder: {
    borderTopWidth: 1,
    borderTopColor: '#f5eef2',
  },
  stepNum: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: {
    fontFamily: Fonts.extraBold,
    fontSize: 13,
    color: Colors.primary,
  },
  stepText: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.black,
  },
  codeCard: {
    gap: Spacing.md,
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    backgroundColor: Colors.lightGray,
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  codeText: {
    fontFamily: Fonts.extraBold,
    fontSize: 24,
    letterSpacing: 3,
    color: Colors.black,
  },
  noCodeText: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.mutedText,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    backgroundColor: Colors.white,
  },
  copyText: {
    fontFamily: Fonts.bold,
    fontSize: 13,
    color: Colors.primary,
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
  },
  shareText: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.white,
  },
  pressed: {
    opacity: 0.85,
  },
  referList: {
    gap: Spacing.sm,
  },
  referRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: '#f0e6eb',
  },
  referAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  referInitial: {
    fontFamily: Fonts.extraBold,
    fontSize: 16,
    color: Colors.primary,
  },
  referInfo: {
    flex: 1,
    gap: 2,
  },
  referName: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  referJoined: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  statusText: {
    fontFamily: Fonts.bold,
    fontSize: 12,
  },
  empty: {
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: '#f0e6eb',
    borderStyle: 'dashed',
  },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.lightGray,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
  emptyTitle: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.black,
  },
  emptyBody: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.mutedText,
    textAlign: 'center',
  },
});
