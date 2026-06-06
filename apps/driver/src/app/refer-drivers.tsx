import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@shedrives/ui/components/shared/screen-header';
import { useToast } from '@shedrives/ui/components/shared/toast';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

import {
  formatNaira,
  referralProgram,
  referredDrivers,
  subscribedCount,
  type ReferredDriver,
} from '@/data/referrals';

const STEPS = [
  'Share your code with drivers you know.',
  'They sign up to drive and subscribe to a plan.',
  `Once ${referralProgram.required} referrals subscribe, your bonus unlocks.`,
];

export default function ReferDriversScreen() {
  const toast = useToast();
  const done = subscribedCount();
  const goal = referralProgram.required;
  const progress = Math.min(1, done / goal);

  const copyCode = async () => {
    await Clipboard.setStringAsync(referralProgram.code);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    toast.show({ message: 'Referral code copied', tone: 'success' });
  };

  const shareInvite = () => {
    Share.share({
      message:
        `Drive with SheDrives and earn on your own schedule. ` +
        `Use my code ${referralProgram.code} when you sign up: ${referralProgram.inviteLink}`,
    });
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <StatusBar style="dark" />
      <ScreenHeader title="Invite & earn" onBack={() => router.back()} />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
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
          <Text style={styles.progressHint}>
            {done >= goal
              ? 'You hit the goal — your bonus is on the way!'
              : `${goal - done} more subscribed ${goal - done === 1 ? 'referral' : 'referrals'} to go.`}
          </Text>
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
          <View style={styles.codeCard}>
            <View style={styles.codeRow}>
              <Text style={styles.codeText}>{referralProgram.code}</Text>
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
        </View>

        {/* Referred list */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            People you&apos;ve referred ({referredDrivers.length})
          </Text>
          {referredDrivers.length === 0 ? (
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <Ionicons name="people-outline" size={28} color={Colors.mutedText} />
              </View>
              <Text style={styles.emptyTitle}>No referrals yet</Text>
              <Text style={styles.emptyBody}>
                Share your code to start inviting drivers. They&apos;ll show up
                here once they sign up.
              </Text>
            </View>
          ) : (
            <View style={styles.referList}>
              {referredDrivers.map((driver) => (
                <ReferredRow key={driver.id} driver={driver} />
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function ReferredRow({ driver }: { driver: ReferredDriver }) {
  const subscribed = driver.status === 'subscribed';
  return (
    <View style={styles.referRow}>
      <View style={styles.referAvatar}>
        <Text style={styles.referInitial}>{driver.name.charAt(0)}</Text>
      </View>
      <View style={styles.referInfo}>
        <Text style={styles.referName}>{driver.name}</Text>
        <Text style={styles.referJoined}>{driver.joinedLabel}</Text>
      </View>
      <View style={[styles.statusPill, subscribed ? styles.statusSubscribed : styles.statusPending]}>
        <Ionicons
          name={subscribed ? 'checkmark-circle' : 'time-outline'}
          size={13}
          color={subscribed ? Colors.success : Colors.mutedText}
        />
        <Text style={[styles.statusText, { color: subscribed ? Colors.success : Colors.mutedText }]}>
          {subscribed ? 'Subscribed' : 'Pending'}
        </Text>
      </View>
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
  section: {
    gap: Spacing.md,
    marginTop: Spacing.md,
  },
  sectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: Colors.primary,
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
  statusSubscribed: {
    backgroundColor: '#E7F6EC',
  },
  statusPending: {
    backgroundColor: Colors.lightGray,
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
