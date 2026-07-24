import { StyleSheet, Text, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import { Colors, Fonts, Radius, Spacing } from "@shedrives/ui/constants/theme";

type Props = {
  /** Bare plan word, e.g. "Weekly" */
  planLabel: string;
  /** Nominal billing period in days — the progress bar's minimum span */
  periodDays: number;
  /** ISO end of the current period */
  endsAt: string;
  autoRenew: boolean;
};

/** "Sat, 26 Jul" */
function formatRenewalDay(iso: string): string {
  return new Date(iso).toLocaleDateString("en-NG", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

// The hero number counts down in whatever unit reads most naturally, so a
// long-running plan says "2 Months Left" rather than "61 Days Left":
//   under a day  → hours      (a daily pass, or the tail of any plan)
//   under a week → days       (the only case that names exact days)
//   under 4 wks  → weeks      (7 days reads as "1 Week Left")
//   beyond that  → months     (a fresh monthly plan reads "1 Month Left")
function remaining(endsAt: string): { value: number; unit: string; msLeft: number } {
  const msLeft = Math.max(0, new Date(endsAt).getTime() - Date.now());

  const hours = Math.ceil(msLeft / 3_600_000);
  if (hours <= 24) {
    return { value: hours, unit: hours === 1 ? "Hour Left" : "Hours Left", msLeft };
  }

  const days = Math.ceil(msLeft / 86_400_000);
  if (days < 7) {
    return { value: days, unit: days === 1 ? "Day Left" : "Days Left", msLeft };
  }

  if (days < 28) {
    const weeks = Math.max(1, Math.round(days / 7));
    return { value: weeks, unit: weeks === 1 ? "Week Left" : "Weeks Left", msLeft };
  }

  const months = Math.max(1, Math.round(days / 30));
  return { value: months, unit: months === 1 ? "Month Left" : "Months Left", msLeft };
}

export function ActivePlanCard({ planLabel, periodDays, endsAt, autoRenew }: Props) {
  const { value, unit, msLeft } = remaining(endsAt);

  const daysLeft = Math.ceil(msLeft / 86_400_000);
  // Renewing early stacks onto the unused time instead of discarding it, so the
  // paid span can run well past one nominal period. Measure the bar against
  // whichever is longer or it would sit pinned at 100%.
  const totalDays = Math.max(periodDays, daysLeft);
  const percentRemaining = Math.round(Math.min(1, Math.max(0, daysLeft / totalDays)) * 100);

  // Counting a year of access in days is unreadable, so the elapsed label
  // switches to months on spans longer than two of them.
  const inMonths = totalDays > 60;
  const totalUnits = inMonths ? Math.max(1, Math.round(totalDays / 30)) : totalDays;
  const elapsedUnits = inMonths
    ? Math.floor((totalDays - daysLeft) / 30) + 1
    : totalDays - daysLeft + 1;
  const unitNumber = Math.min(totalUnits, Math.max(1, elapsedUnits));

  return (
    <View style={styles.card}>
      <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <LinearGradient id="planGradient" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#ff3ba1" />
            <Stop offset="1" stopColor="#e10c7c" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#planGradient)" />
      </Svg>

      <View style={styles.headRow}>
        <Text style={styles.eyebrow}>CURRENT PLAN</Text>
        {/* Cancelling only stops auto-renew — the plan stays genuinely active
            until the paid period runs out, so the badge stays "Active" and the
            line below carries the "ends on" news instead. */}
        <View style={styles.statusPill}>
          <View style={styles.statusDot} />
          <Text style={styles.statusText}>Active</Text>
        </View>
      </View>

      <Text style={styles.planName}>{planLabel}</Text>

      <View style={styles.countRow}>
        <Text style={styles.countValue}>{value}</Text>
        <Text style={styles.countUnit}>{unit}</Text>
      </View>

      <Text style={styles.renewLine}>
        {autoRenew
          ? `Your plan renews on ${formatRenewalDay(endsAt)}`
          : `Your plan ends on ${formatRenewalDay(endsAt)}`}
      </Text>

      <View style={styles.track}>
        <View style={[styles.fill, { width: `${percentRemaining}%` }]} />
      </View>

      <View style={styles.footRow}>
        <Text style={styles.footText}>
          {totalDays > 1
            ? `${inMonths ? "Month" : "Day"} ${unitNumber} of ${totalUnits}`
            : "Today only"}
        </Text>
        <Text style={styles.footText}>{percentRemaining}% remaining</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: Spacing.xl,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    overflow: "hidden",
    // Android needs a solid background to cast an elevation shadow (the gradient
    // is a child SVG); it also stands in if the SVG fails to paint.
    backgroundColor: Colors.primary,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 6,
  },

  headRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  eyebrow: {
    fontFamily: Fonts.bold,
    fontSize: 11,
    letterSpacing: 1,
    color: "rgba(255,255,255,0.8)",
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    backgroundColor: "rgba(255,255,255,0.22)",
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: "#4ade80",
  },
  statusText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    color: Colors.white,
  },

  planName: {
    fontFamily: Fonts.extraBold,
    fontSize: 30,
    color: Colors.white,
    marginTop: Spacing.md,
  },

  countRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: Spacing.sm,
    marginTop: Spacing.lg,
  },
  countValue: {
    fontFamily: Fonts.extraBold,
    fontSize: 52,
    lineHeight: 56,
    letterSpacing: -1,
    color: Colors.white,
  },
  countUnit: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.white,
  },

  renewLine: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: "rgba(255,255,255,0.88)",
    marginTop: 2,
  },

  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.3)",
    overflow: "hidden",
    marginTop: Spacing.lg,
  },
  fill: {
    height: "100%",
    borderRadius: 3,
    backgroundColor: Colors.white,
  },

  footRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: Spacing.sm,
  },
  footText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: "rgba(255,255,255,0.88)",
  },
});
