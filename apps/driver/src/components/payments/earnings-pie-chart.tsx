import { memo } from "react";
import { StyleSheet, Text, View } from "react-native";

import { Colors, Fonts } from "@shedrives/ui/constants/theme";

export type ChartData = {
  label: string;
  value: number;
  color: string;
};

type Props = {
  data: ChartData[];
  // Kept for call-site compatibility (previously the donut's centre / diameter);
  // this pure-View breakdown doesn't need them.
  centerAmount?: string;
  size?: number;
};

function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

// Earnings-by-ride-type breakdown. Rendered with plain Views (no SVG) so it
// draws identically on iOS and Android — the previous SVG donut relied on arc
// <Path>s, and a single ride type produced a degenerate 360° arc that Android's
// renderer drew as nothing, leaving the chart blank. A proportion bar handles a
// single 100% segment cleanly and reads as a modern earnings breakdown.
function EarningsBreakdownBase({ data }: Props) {
  // Guard against a zero total so the flex weights and percentages stay finite.
  const total = data.reduce((sum, item) => sum + item.value, 0) || 1;

  return (
    <View style={styles.container}>
      {/* Proportion bar: each segment's width is its share of the total. */}
      <View style={styles.bar}>
        {data.map((item, idx) => (
          <View
            key={idx}
            style={{ flex: Math.max(item.value, 0), backgroundColor: item.color }}
          />
        ))}
      </View>

      {/* Legend: colour • label on the left, amount + share on the right. */}
      <View style={styles.legend}>
        {data.map((item, idx) => {
          const pct = Math.round((item.value / total) * 100);
          return (
            <View key={idx} style={styles.legendItem}>
              <View style={styles.legendLeft}>
                <View style={[styles.legendDot, { backgroundColor: item.color }]} />
                <Text style={styles.legendLabel} numberOfLines={1}>
                  {item.label}
                </Text>
              </View>
              <View style={styles.legendRight}>
                <Text style={styles.legendAmount}>{formatNaira(item.value)}</Text>
                <Text style={styles.legendPct}>{pct}%</Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

// Memoised so it only re-renders when its props actually change.
export const EarningsPieChart = memo(EarningsBreakdownBase);

const styles = StyleSheet.create({
  container: {
    gap: 20,
  },
  bar: {
    flexDirection: "row",
    height: 14,
    borderRadius: 7,
    overflow: "hidden",
    backgroundColor: Colors.lightGray,
  },
  legend: {
    gap: 14,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  legendLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minWidth: 0,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendLabel: {
    flexShrink: 1,
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.black,
  },
  legendRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  legendAmount: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
  },
  legendPct: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.mutedText,
    minWidth: 34,
    textAlign: "right",
  },
});
