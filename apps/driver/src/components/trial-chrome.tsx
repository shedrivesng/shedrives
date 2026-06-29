import { Ionicons } from "@expo/vector-icons";
import { getDriverEntitlement, type DriverEntitlement } from "@shedrives/api";
import { Colors, Fonts } from "@shedrives/ui/constants/theme";
import { router, useSegments } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { AppState, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Thin strip BELOW the notch — the only extra space the banner adds. Kept small.
const BAR_HEIGHT = 30;

// Pre-app routes (welcome / onboarding / auth / KYC). The subscribe banner is
// in-app chrome, so it must NOT show here — only once the driver is inside the
// app. Matched against the top route segment.
const PRE_APP_ROUTES = new Set([
  "index",
  "welcome",
  "onboarding",
  "login",
  "sign-up",
  "verify-otp",
  "verify-email",
  "kyc",
  "face-verification",
  "under-review",
]);

// Coarse "time left" for the always-on trial bar: days+hours, then hours+mins,
// then minutes in the final stretch.
function formatLeft(trialEndsAt: string | null): string {
  if (!trialEndsAt) return "";
  const ms = new Date(trialEndsAt).getTime() - Date.now();
  if (ms <= 0) return "ending now";
  const totalMin = Math.floor(ms / 60000);
  const d = Math.floor(totalMin / 1440);
  const h = Math.floor((totalMin % 1440) / 60);
  const m = totalMin % 60;
  if (d > 0) return `${d}d ${h}h left`;
  if (h > 0) return `${h}h ${m}m left`;
  return `${m}m left`;
}

/**
 * App-wide chrome for drivers on the free trial. While the trial is active it
 * overlays a persistent, NON-dismissable bar above every screen counting down to
 * the end, tappable to the subscribe flow.
 *
 * Layout: the bar is an absolute overlay covering [notch + BAR_HEIGHT]; children
 * just get BAR_HEIGHT of top padding so content begins right under it. This
 * reserves only BAR_HEIGHT of extra space (the notch was always there) and does
 * NOT depend on overriding safe-area context — robust across versions.
 * Renders nothing for subscribed, expired, or non-driver/sessionless users.
 */
export function TrialChrome({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const [ent, setEnt] = useState<DriverEntitlement | null>(null);
  // A ticking value so the countdown text refreshes without a network call.
  const [, setTick] = useState(0);

  const refresh = useCallback(() => {
    getDriverEntitlement()
      .then(setEnt)
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    refresh();
    // Refresh the countdown text every 30s; re-check entitlement every 5 min and
    // whenever the app returns to the foreground (catches subscribing / expiry).
    const tickId = setInterval(() => setTick((t) => t + 1), 30_000);
    const entId = setInterval(refresh, 300_000);
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") refresh();
    });
    return () => {
      clearInterval(tickId);
      clearInterval(entId);
      sub.remove();
    };
  }, [refresh]);

  // Hide the banner on welcome / onboarding / auth screens — it's in-app chrome.
  const segments = useSegments();
  const onPreApp = PRE_APP_ROUTES.has((segments[0] as string) ?? "index");
  const showBar = ent?.source === "trial" && !onPreApp;

  return (
    <View style={styles.root}>
      <View style={[styles.fill, showBar && { paddingTop: BAR_HEIGHT }]}>{children}</View>

      {showBar ? (
        <Pressable
          onPress={() => router.push("/(tabs)/subscriptions")}
          style={[styles.bar, { paddingTop: insets.top, height: insets.top + BAR_HEIGHT }]}>
          <Ionicons name="time-outline" size={14} color={Colors.white} />
          <Text style={styles.text} numberOfLines={1}>
            Free trial · {formatLeft(ent?.trialEndsAt ?? null)}
          </Text>
          <Text style={styles.cta}>Subscribe</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  fill: { flex: 1 },
  bar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    elevation: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 16,
    backgroundColor: Colors.primary,
  },
  text: {
    fontFamily: Fonts.medium,
    fontSize: 12.5,
    color: Colors.white,
  },
  cta: {
    fontFamily: Fonts.bold,
    fontSize: 12.5,
    color: Colors.white,
    textDecorationLine: "underline",
  },
});
