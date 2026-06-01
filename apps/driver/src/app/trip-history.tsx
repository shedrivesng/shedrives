import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Fragment, useCallback, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ScreenHeader } from "@shedrives/ui/components/shared/screen-header";
import { Colors, Fonts, Spacing } from "@shedrives/ui/constants/theme";

import { HistoryFilterChip } from "@/components/rides/history-filter-chip";
import { TripHistoryItem } from "@/components/rides/trip-history-item";
import { tripHistory, type TripHistoryEntry } from "@/data/rides";

export default function TripHistoryScreen() {
  const [rangeFilter, setRangeFilter] = useState("Last 7 days");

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

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}>
        <HistoryFilterChip
          label={rangeFilter}
          active
          onPress={() => setRangeFilter(rangeFilter)}
        />
        <HistoryFilterChip label="Sort" leadingIcon="swap-vertical" />
        <HistoryFilterChip label="Status" />
        <HistoryFilterChip label="Payment" />
      </ScrollView>

      <ScrollView
        contentContainerStyle={styles.listWrap}
        showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionTitle}>January 2026</Text>
        {tripHistory.map((entry, i) => (
          <Fragment key={entry.id}>
            <TripHistoryItem
              entry={entry}
              onPress={() => handleItemPress(entry)}
            />
            {i < tripHistory.length - 1 ? (
              <View style={styles.divider} />
            ) : null}
          </Fragment>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  sectionTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 18,
    color: Colors.black,
  },
  filterRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.md,
  },
  listWrap: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
  },
  divider: {
    height: 1,
    backgroundColor: "#f0f0f0",
  },
});
