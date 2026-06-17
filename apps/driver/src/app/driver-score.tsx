import { getDriverScore, type DriverScore, type ScoreFactor } from '@shedrives/api';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@shedrives/ui/components/shared/screen-header';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { usePullRefresh } from '@shedrives/ui/lib/use-pull-refresh';

export default function DriverScoreScreen() {
  const [score, setScore] = useState<DriverScore | null>(null);

  // Fetch the live score; fall back to a zeroed score on error so the screen
  // still renders something coherent.
  const load = useCallback(async () => {
    try {
      const data = await getDriverScore();
      setScore(data);
    } catch {
      setScore((prev) =>
        prev ?? {
          value: 0,
          status: 'warning',
          statusLabel: 'Getting started',
          summary:
            'Your driver score reflects how reliably you complete rides and how riders rate you.',
          factors: [],
          tips: [],
        },
      );
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const { refreshing, onRefresh } = usePullRefresh(load);

  if (!score) {
    return (
      <SafeAreaView style={styles.root} edges={['top']}>
        <StatusBar style="dark" />
        <ScreenHeader title="Driver score" onBack={() => router.back()} />
        <View style={styles.loading}>
          <ActivityIndicator color={Colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  const isWarning = score.status === 'warning';
  const accent = isWarning ? Colors.danger : Colors.success;

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <StatusBar style="dark" />
      <ScreenHeader title="Driver score" onBack={() => router.back()} />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }>
        {/* Score gauge */}
        <View style={styles.gaugeBlock}>
          <View style={[styles.ring, { borderColor: accent }]}>
            <Text style={[styles.ringValue, { color: accent }]}>{score.value}</Text>
            <Text style={styles.ringOutOf}>out of 100</Text>
          </View>
          <View style={[styles.statusPill, { backgroundColor: isWarning ? '#FDECEC' : '#E7F6EC' }]}>
            <Ionicons
              name={isWarning ? 'alert-circle' : 'checkmark-circle'}
              size={15}
              color={accent}
            />
            <Text style={[styles.statusText, { color: accent }]}>{score.statusLabel}</Text>
          </View>
        </View>

        <Text style={styles.summary}>{score.summary}</Text>

        {/* Factor breakdown */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>What makes up your score</Text>
          <View style={styles.factorList}>
            {score.factors.map((factor) => (
              <FactorRow key={factor.id} factor={factor} />
            ))}
          </View>
        </View>

        {/* Tips */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>How to improve</Text>
          <View style={styles.tipsCard}>
            {score.tips.map((tip, i) => (
              <View key={tip} style={[styles.tipRow, i > 0 && styles.tipRowBorder]}>
                <View style={styles.tipBullet}>
                  <Ionicons name="arrow-up" size={13} color={Colors.primary} />
                </View>
                <Text style={styles.tipText}>{tip}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function FactorRow({ factor }: { factor: ScoreFactor }) {
  const low = factor.percent < 50;
  const barColor = low ? Colors.danger : factor.percent < 80 ? '#d97706' : Colors.success;

  return (
    <View style={styles.factor}>
      <View style={styles.factorTop}>
        <Text style={styles.factorLabel}>{factor.label}</Text>
        <Text style={styles.factorPercent}>{factor.percent}%</Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${factor.percent}%`, backgroundColor: barColor }]} />
      </View>
      <Text style={styles.factorHint}>{factor.hint}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
    gap: Spacing.xl,
  },
  gaugeBlock: {
    alignItems: 'center',
    gap: Spacing.md,
    paddingTop: Spacing.sm,
  },
  ring: {
    width: 168,
    height: 168,
    borderRadius: 84,
    borderWidth: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringValue: {
    fontFamily: Fonts.extraBold,
    fontSize: 52,
  },
  ringOutOf: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.mutedText,
    marginTop: -4,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radius.pill,
  },
  statusText: {
    fontFamily: Fonts.bold,
    fontSize: 13,
  },
  summary: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: Colors.mutedText,
    textAlign: 'center',
  },
  section: {
    gap: Spacing.xl,
  },
  sectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: Colors.darkGray,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  factorList: {
    gap: Spacing.xxl,
  },
  factor: {
    gap: 6,
  },
  factorTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  factorLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
  },
  factorPercent: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.black,
  },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.lightGray,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 4,
  },
  factorHint: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
  },
  tipsCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: '#f0e6eb',
    paddingHorizontal: Spacing.lg,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
  },
  tipRowBorder: {
    borderTopWidth: 1,
    borderTopColor: '#f5eef2',
  },
  tipBullet: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipText: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.black,
    lineHeight: 20,
  },
});
