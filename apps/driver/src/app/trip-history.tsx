import * as Haptics from "expo-haptics";
import { router, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Fragment, useCallback, useMemo, useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { listDriverRides, type Ride } from "@shedrives/api";
import { EmptyState } from "@shedrives/ui/components/ui/empty-state";
import { ScreenHeader } from "@shedrives/ui/components/shared/screen-header";
import { Colors, Spacing } from "@shedrives/ui/constants/theme";
import { usePullRefresh } from "@shedrives/ui/lib/use-pull-refresh";

import { HistoryFilterChip } from "@/components/rides/history-filter-chip";
import { TripHistoryItem } from "@/components/rides/trip-history-item";
import { type TripHistoryEntry } from "@/data/rides";

// Filter options — chips cycle through these on tap.
const RANGES = ["All time", "Last 7 days", "Last 30 days"] as const;
const SORTS = ["Newest", "Oldest"] as const;
const STATUSES = ["All", "Finished", "Cancelled"] as const;
type Range = (typeof RANGES)[number];
type Sort = (typeof SORTS)[number];
type Status = (typeof STATUSES)[number];

const RANGE_DAYS: Record<Range, number | null> = {
  "All time": null,
  "Last 7 days": 7,
  "Last 30 days": 30,
};

// Next value in a cyclic option list.
function cycle<T>(options: readonly T[], current: T): T {
  return options[(options.indexOf(current) + 1) % options.length];
}

// Map a finished driver ride to the trip-history row view-model.
function toEntry(r: Ride): TripHistoryEntry {
  return {
    id: r.id,
    status: r.status === "completed" ? "finished" : "cancelled",
    dateLabel: new Date(r.created_at).toLocaleDateString("en-NG", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }),
    location: `${r.pickup ?? "-"} → ${r.dropoff ?? "-"}`,
    amount: r.fare,
    tripId: r.id,
  };
}

export default function TripHistoryScreen() {
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState<Range>("All time");
  const [sort, setSort] = useState<Sort>("Newest");
  const [status, setStatus] = useState<Status>("All");

  const load = useCallback(async () => {
    try {
      const rows = await listDriverRides();
      setRides(rows);
    } catch {
      // keep current list
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      load().finally(() => {
        if (active) setLoading(false);
      });
      return () => {
        active = false;
      };
    }, [load]),
  );

  const { refreshing, onRefresh } = usePullRefresh(load);

  // Apply status + date-range filters, then sort, then map to row view-models.
  const entries = useMemo<TripHistoryEntry[]>(() => {
    const cutoff = RANGE_DAYS[range] != null ? Date.now() - RANGE_DAYS[range]! * 86400000 : null;
    const filtered = rides.filter((r) => {
      if (status === "Finished" && r.status !== "completed") return false;
      if (status === "Cancelled" && r.status !== "cancelled") return false;
      if (cutoff != null && new Date(r.created_at).getTime() < cutoff) return false;
      return true;
    });
    filtered.sort((a, b) => {
      const diff = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      return sort === "Newest" ? -diff : diff;
    });
    return filtered.map(toEntry);
  }, [rides, range, sort, status]);

  const handleItemPress = useCallback((entry: TripHistoryEntry) => {
    if (entry.status === "finished" && entry.tripId) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      router.push({ pathname: "/rides/[id]", params: { id: entry.tripId } });
    }
  }, []);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <SafeAreaView edges={["top"]}>
        <ScreenHeader title="Trip History" onBack={() => router.back()} />
      </SafeAreaView>

      {rides.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterScroll}
          contentContainerStyle={styles.filterRow}>
          <HistoryFilterChip
            label={range}
            active={range !== "All time"}
            onPress={() => {
              Haptics.selectionAsync();
              setRange(cycle(RANGES, range));
            }}
          />
          <HistoryFilterChip
            label={sort}
            leadingIcon="swap-vertical"
            active={sort !== "Newest"}
            onPress={() => {
              Haptics.selectionAsync();
              setSort(cycle(SORTS, sort));
            }}
          />
          <HistoryFilterChip
            label={status === "All" ? "Status" : status}
            active={status !== "All"}
            onPress={() => {
              Haptics.selectionAsync();
              setStatus(cycle(STATUSES, status));
            }}
          />
        </ScrollView>
      ) : null}

      {/* One scroll view whose content grows to fill: the empty/loading states
          centre, while a populated list starts at the top (same pattern as the
          rider Rides tab). This is what keeps the list from floating to the
          middle of the screen on Android. */}
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }>
        {loading ? (
          <View style={styles.centerFill}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : entries.length === 0 ? (
          <EmptyState
            icon="car-outline"
            title={rides.length === 0 ? "No trips yet" : "No trips match these filters"}
            body={
              rides.length === 0
                ? "Your completed and cancelled rides will show up here."
                : "Try a wider date range or a different status."
            }
          />
        ) : (
          entries.map((entry, i) => (
            <Fragment key={entry.id}>
              <TripHistoryItem entry={entry} onPress={() => handleItemPress(entry)} />
              {i < entries.length - 1 ? <View style={styles.divider} /> : null}
            </Fragment>
          ))
        )}
      </ScrollView>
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
    alignItems: "center",
    justifyContent: "center",
  },
  // Keep the horizontal chip strip at its natural height so it never expands to
  // eat vertical space (which pushed the list down on Android).
  filterScroll: {
    flexGrow: 0,
  },
  filterRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.md,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
  },
  divider: {
    height: 1,
    backgroundColor: "#f0f0f0",
  },
});
