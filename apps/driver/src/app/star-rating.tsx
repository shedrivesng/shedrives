import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getDriverRatingSummary, type DriverRatingReview, type DriverRatingSummary } from '@shedrives/api';
import { EmptyState } from '@shedrives/ui/components/ui/empty-state';
import { ScreenHeader } from '@shedrives/ui/components/shared/screen-header';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { usePullRefresh } from '@shedrives/ui/lib/use-pull-refresh';

const STAR_COLOR = '#f5a623';

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <View style={styles.starsRow}>
      {[1, 2, 3, 4, 5].map((i) => {
        const name = value >= i ? 'star' : value >= i - 0.5 ? 'star-half' : 'star-outline';
        return <Ionicons key={i} name={name} size={size} color={STAR_COLOR} />;
      })}
    </View>
  );
}

export default function StarRatingScreen() {
  const [summary, setSummary] = useState<DriverRatingSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const s = await getDriverRatingSummary();
      setSummary(s);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load your ratings.');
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

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <StatusBar style="dark" />
      <ScreenHeader title="Star rating" onBack={() => router.back()} />

      {loading ? (
        <View style={styles.centerFill}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : error ? (
        <View style={styles.centerFill}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : !summary || summary.totalRatings === 0 ? (
        <EmptyState
          icon="star-outline"
          title="No ratings yet"
          body="Ratings from riders will appear here after you complete trips."
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
          }>
          {/* Average */}
          <View style={styles.summaryBlock}>
            <Text style={styles.average}>{summary.average.toFixed(2)}</Text>
            <Stars value={summary.average} size={22} />
            <Text style={styles.totalText}>Based on {summary.totalRatings} rider ratings</Text>
          </View>

          {/* Distribution */}
          <View style={styles.distCard}>
            {summary.distribution.map((row) => {
              const pct = summary.totalRatings ? (row.count / summary.totalRatings) * 100 : 0;
              return (
                <View key={row.stars} style={styles.distRow}>
                  <Text style={styles.distStar}>{row.stars}</Text>
                  <Ionicons name="star" size={12} color={STAR_COLOR} />
                  <View style={styles.distTrack}>
                    <View style={[styles.distFill, { width: `${pct}%` }]} />
                  </View>
                  <Text style={styles.distCount}>{row.count}</Text>
                </View>
              );
            })}
          </View>

          {/* Reviews */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recent feedback</Text>
            <View style={styles.reviewList}>
              {summary.reviews.map((review) => (
                <ReviewCard key={review.id} review={review} />
              ))}
            </View>
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function ReviewCard({ review }: { review: DriverRatingReview }) {
  return (
    <View style={styles.reviewCard}>
      <View style={styles.reviewHeader}>
        <Text style={styles.reviewName}>Rider</Text>
        <Text style={styles.reviewDate}>{formatDate(review.created_at)}</Text>
      </View>
      <Stars value={review.rating} size={13} />
      {review.message ? <Text style={styles.reviewComment}>{review.message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  centerFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
  },
  errorText: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.danger,
    textAlign: 'center',
  },
  scroll: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
    gap: Spacing.xl,
  },
  starsRow: {
    flexDirection: 'row',
    gap: 3,
  },
  summaryBlock: {
    alignItems: 'center',
    gap: Spacing.sm,
    paddingTop: Spacing.sm,
  },
  average: {
    fontFamily: Fonts.extraBold,
    fontSize: 56,
    color: Colors.black,
  },
  totalText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
  },
  distCard: {
    gap: Spacing.sm,
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    backgroundColor: Colors.lightGray,
  },
  distRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  distStar: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.black,
    width: 10,
    textAlign: 'center',
  },
  distTrack: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#e6e0e3',
    overflow: 'hidden',
  },
  distFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: STAR_COLOR,
  },
  distCount: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.mutedText,
    width: 34,
    textAlign: 'right',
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
  reviewList: {
    gap: Spacing.md,
  },
  reviewCard: {
    gap: 6,
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: '#f0e6eb',
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reviewName: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  reviewDate: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
  },
  reviewComment: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.black,
    marginTop: 2,
  },
});
