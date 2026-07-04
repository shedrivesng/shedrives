import { memo, useMemo } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

import { Colors, Fonts } from "@shedrives/ui/constants/theme";
import { Text } from "react-native";

export type ChartData = {
  label: string;
  value: number;
  color: string;
};

type Props = {
  data: ChartData[];
  centerAmount: string;
  size?: number;
};

interface PieSlice {
  startAngle: number;
  endAngle: number;
  color: string;
  label: string;
  value: number;
}

function generatePieSlices(data: ChartData[]): PieSlice[] {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  let currentAngle = -Math.PI / 2; // Start from the top
  const slices: PieSlice[] = [];

  data.forEach((item) => {
    const sliceAngle = (item.value / total) * 2 * Math.PI;
    slices.push({
      startAngle: currentAngle,
      endAngle: currentAngle + sliceAngle,
      color: item.color,
      label: item.label,
      value: item.value,
    });
    currentAngle += sliceAngle;
  });

  return slices;
}

function polarToCartesian(angle: number, radius: number) {
  return {
    x: radius * Math.cos(angle),
    y: radius * Math.sin(angle),
  };
}

function describeArc(
  centerX: number,
  centerY: number,
  radius: number,
  startAngle: number,
  endAngle: number,
): string {
  const start = polarToCartesian(startAngle, radius);
  const end = polarToCartesian(endAngle, radius);
  const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;

  return [
    `M ${centerX} ${centerY}`,
    `L ${centerX + start.x} ${centerY + start.y}`,
    `A ${radius} ${radius} 0 ${largeArc} 1 ${centerX + end.x} ${centerY + end.y}`,
    "Z",
  ].join(" ");
}

function EarningsPieChartBase({ data, centerAmount, size = 180 }: Props) {
  const radius = size / 2 - 10;
  const center = size / 2;
  // Recompute the arcs only when the slice data changes, not on every parent
  // re-render (e.g. pull-to-refresh spinner state on the earnings screen).
  const slices = useMemo(() => generatePieSlices(data), [data]);

  return (
    <View style={styles.container}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {slices.map((slice, idx) => (
          <Path
            key={idx}
            d={describeArc(
              center,
              center,
              radius,
              slice.startAngle,
              slice.endAngle,
            )}
            fill={slice.color}
            strokeWidth={0}
          />
        ))}

        {/* Center circle for donut effect */}
        <Circle cx={center} cy={center} r={radius * 0.55} fill={Colors.white} />
      </Svg>

      {/* Center text overlay */}
      <View style={styles.centerContent}>
        <Text style={styles.centerAmount}>{centerAmount}</Text>
      </View>

      {/* Legend */}
      <View style={styles.legend}>
        {data.map((item, idx) => (
          <View key={idx} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: item.color }]} />
            <Text style={styles.legendLabel}>{item.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// Memoised so it only re-renders when its props actually change.
export const EarningsPieChart = memo(EarningsPieChartBase);

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    gap: 24,
  },
  centerContent: {
    position: "absolute",
    width: 180,
    height: 180,
    alignItems: "center",
    justifyContent: "center",
  },
  centerAmount: {
    fontFamily: Fonts.extraBold,
    fontSize: 24,
    color: Colors.black,
    textAlign: "center",
  },
  legend: {
    width: "100%",
    gap: 12,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendLabel: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.black,
  },
});
