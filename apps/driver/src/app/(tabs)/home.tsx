import {
  getDriverEarnings,
  getDriverEntitlement,
  getMyProfile,
  getPayoutAccount,
  type DriverEntitlement,
} from "@shedrives/api";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useRef, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Circle } from "react-native-maps";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  MapBackground,
  PORT_HARCOURT_REGION,
  type MapBackgroundHandle,
} from "@shedrives/ui/components/map/map-background";
import { VehicleMarker } from "@shedrives/ui/components/map/vehicle-marker";
import { DraggableSheet } from "@shedrives/ui/components/shared/draggable-sheet";
import { MapSosButton } from "@shedrives/ui/components/shared/map-sos-button";
import { useToast } from "@shedrives/ui/components/shared/toast";
import { Colors, Fonts, Radius, Spacing } from "@shedrives/ui/constants/theme";

import { AlertCard } from "@/components/home/alert-card";
import { DriverMetricCard } from "@/components/home/driver-metric-card";
import { LocationPermissionSheet } from "@/components/home/location-permission-sheet";
import { getCurrentLocation, hasLocationPermission } from "@/lib/location";
import { useLiveLocation } from "@/lib/use-live-location";
import { setOnline, setOnBreak, useDriverStatus } from "@/lib/driver-status";
import { RangeFilterSheet } from "@/components/home/range-filter-sheet";
import { RangePinButton } from "@/components/home/range-pin-button";
import { PayoutPromptModal } from "@/components/home/payout-prompt-modal";
import { Sidebar } from "@/components/home/sidebar";
import { TakeBreakModal } from "@/components/home/take-break-modal";
import { listMyReferrals, referralProgram, subscribedCount } from "@/data/referrals";
import { markPayoutPromptShown, shouldShowPayoutPrompt } from "@/lib/payout-prompt";

const SHEET_COLLAPSED = 100;
const SHEET_EXPANDED = 360;

function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function DriverHomeTab() {
  const live = useLiveLocation();
  const mapRef = useRef<MapBackgroundHandle>(null);
  const { online, onBreak } = useDriverStatus();
  const { show } = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [breakModalOpen, setBreakModalOpen] = useState(false)
  const [locationSheetVisible, setLocationSheetVisible] = useState(false);
  const [rangeKm, setRangeKm] = useState(2);
  const [rangeSheetVisible, setRangeSheetVisible] = useState(false);
  const [rewardsOpen, setRewardsOpen] = useState(false);
  const [todayEarnings, setTodayEarnings] = useState<number | null>(null);
  const [referralSubs, setReferralSubs] = useState(0);
  const [payoutPromptVisible, setPayoutPromptVisible] = useState(false);
  // Trial / subscription access state — gates "Go online" and drives the banner.
  const [entitlement, setEntitlement] = useState<DriverEntitlement | null>(null);

  // Rewards unlock once enough referred drivers subscribe (see /refer-drivers).
  const rewardsComplete = referralSubs >= referralProgram.required;

  // Today's earnings for the header badge — refreshed each time Home mounts so
  // it reflects rides completed since last visit.
  useEffect(() => {
    let cancelled = false;
    getDriverEarnings("today")
      .then((data) => {
        if (!cancelled) setTodayEarnings(data.total);
      })
      .catch(() => {
        if (!cancelled) setTodayEarnings(0);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // How many referred drivers have subscribed — drives the rewards card state.
  useEffect(() => {
    let cancelled = false;
    listMyReferrals()
      .then((list) => {
        if (!cancelled) setReferralSubs(subscribedCount(list));
      })
      .catch(() => {
        if (!cancelled) setReferralSubs(0);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // If an inspector rejects or deactivates the account while the driver is in
  // the app, bounce them to the review wall on the next time Home gains focus
  // (rather than waiting for a cold restart).
  useFocusEffect(
    useCallback(() => {
      let active = true;
      // Refresh access state on every focus so the trial countdown stays current
      // and a lapse mid-session immediately gates "Go online".
      getDriverEntitlement()
        .then((e) => {
          if (active) setEntitlement(e);
        })
        .catch(() => undefined);
      getMyProfile()
        .then(async (p) => {
          if (!active || !p) return;
          const cleared = p.verification_status === "verified" && p.is_active !== false;
          if (!cleared) {
            router.replace("/under-review");
            return;
          }
          // Cleared driver: nudge for a payout account if they haven't added one
          // (occasionally — at most once a day, see payout-prompt throttle).
          const account = await getPayoutAccount();
          if (active && !account && (await shouldShowPayoutPrompt())) {
            setPayoutPromptVisible(true);
            await markPayoutPromptShown();
          }
        })
        .catch(() => undefined);
      return () => {
        active = false;
      };
    }, [])
  );

  // Only prompt when location isn't already granted. Once the OS grants it the
  // status sticks, so the sheet won't reappear on later visits.
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    hasLocationPermission().then((granted) => {
      if (active && !granted) {
        timer = setTimeout(() => setLocationSheetVisible(true), 300);
      }
    });
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  const toggleOnline = useCallback(() => {
    // Going offline is always allowed; going online needs an active trial or
    // subscription. We only block when we KNOW they're not entitled (fail open
    // while still loading so a legitimate driver is never stuck).
    if (!online && entitlement?.entitled === false) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      show({
        message: entitlement.trialEndsAt
          ? "Your free trial has ended. Subscribe to go online."
          : "Subscribe to go online.",
        tone: "error",
      });
      router.push("/(tabs)/subscriptions");
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setOnline(!online);
  }, [online, entitlement, show]);

  const openSidebar = useCallback(() => {
    Haptics.selectionAsync();
    setSidebarOpen(true);
  }, []);

  const openRangeSheet = useCallback(() => {
    Haptics.selectionAsync();
    setRangeSheetVisible(true);
  }, []);

  const openBreakModal = useCallback(() => {
    // A break only suppresses incoming requests, which only arrive while online.
    if (!online) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      show({ message: "You can take a break after going online.", tone: "error" });
      return;
    }
    Haptics.selectionAsync();
    setBreakModalOpen(true);
  }, [online, show]);

  const startBreak = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setOnBreak(true);
    setBreakModalOpen(false);
  }, []);

  const endBreak = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setOnBreak(false);
  }, []);

  const handleLocationAllow = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setLocationSheetVisible(false);
    // Trigger the real OS location prompt.
    getCurrentLocation().catch(() => {});
  }, []);

  const handleLocationClose = useCallback(() => {
    setLocationSheetVisible(false);
  }, []);

  const goOnlineCta = (
    <Pressable
      onPress={toggleOnline}
      style={[styles.cta, online ? styles.ctaOnline : styles.ctaOffline]}>
      <Text style={[styles.ctaText, !online && styles.ctaTextOffline]}>
        {online ? "Go offline" : "Go online"}
      </Text>
    </Pressable>
  );

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <MapBackground ref={mapRef} centerOn={live}>
        {/* Reach circle — how far out riders can reach this driver, set via the
            range button. Centred on the live car position (falls back to the
            default region before a fix), radius in metres. */}
        <Circle
          center={
            live ?? {
              latitude: PORT_HARCOURT_REGION.latitude,
              longitude: PORT_HARCOURT_REGION.longitude,
            }
          }
          radius={rangeKm * 1000}
          strokeColor={Colors.primary}
          strokeWidth={2}
          fillColor="rgba(255,20,147,0.12)"
        />
        {live ? (
          <VehicleMarker
            coordinate={live}
            source={require("@/assets/images/birdseye-driver.webp")}
          />
        ) : null}
      </MapBackground>

      <SafeAreaView
        edges={["top"]}
        pointerEvents="box-none"
        style={styles.topOverlay}>
        <View style={styles.topRow} pointerEvents="box-none">
          <View style={styles.leftStack}>
            <Pressable
              onPress={openSidebar}
              style={styles.iconCircle}
              hitSlop={8}>
              <Ionicons name="menu" size={22} color={Colors.black} />
            </Pressable>
            <Pressable
              onPress={onBreak ? endBreak : openBreakModal}
              style={[
                styles.iconCircle,
                onBreak && styles.iconCircleActive,
                !online && !onBreak && styles.iconCircleDisabled,
              ]}
              hitSlop={8}>
              <Ionicons
                name="hand-left-outline"
                size={20}
                color={onBreak ? Colors.white : Colors.black}
              />
            </Pressable>
          </View>

          <Pressable
            style={styles.earningsBadge}
            onPress={() => router.push("/payment")}>
            <Text style={styles.earningsValue}>
              {todayEarnings == null ? "—" : formatNaira(todayEarnings)}
            </Text>
            <Text style={styles.earningsLabel}>Today</Text>
          </Pressable>

          <View style={styles.rightStack}>
            <MapSosButton />
            <RangePinButton rangeKm={rangeKm} onPress={openRangeSheet} />
          </View>
        </View>
      </SafeAreaView>

      {/* Floating recenter button, parked bottom-right above the collapsed sheet
          and Go online CTA — mirrors the rider home placement. */}
      <Pressable
        style={[styles.iconCircle, styles.locateBtn]}
        onPress={() => mapRef.current?.recenter()}
        hitSlop={8}>
        <Ionicons name="locate" size={20} color={Colors.primary} />
      </Pressable>

      <View style={styles.sheetWrap} pointerEvents="box-none">
        <DraggableSheet
          collapsedHeight={SHEET_COLLAPSED}
          expandedHeight={SHEET_EXPANDED}
          aboveContent={goOnlineCta}>
          {/* Subscribe prompt once the trial has ended (the live countdown during
              the trial lives in the always-on top bar). Hidden for subscribers. */}
          {entitlement && !entitlement.entitled ? (
            <AlertCard
              icon="alert"
              title="Free trial ended"
              subtitle="Subscribe to go back online"
              tone="warning"
              onPress={() => router.push("/(tabs)/subscriptions")}
            />
          ) : null}
          <AlertCard
            icon="calendar"
            title="Scheduled Rides available"
            subtitle="View open requests in your area"
            tone="info"
            onPress={() => router.push("/scheduled-rides")}
          />
          <AlertCard
            icon="gift"
            title="Earn extra earnings up to ₦10,000"
            subtitle="Invite friends to drive"
            tone="reward"
            onPress={() => router.push("/refer-drivers")}
          />

            <DriverMetricCard
              label="Rewards"
              value={rewardsComplete ? "Paid" : "Inactive"}
              locked={!rewardsComplete}
              badge={rewardsComplete ? "View" : "Increase scores"}
              badgeTone={rewardsComplete ? "success" : "warning"}
              onPress={() => setRewardsOpen(true)}
            />
        </DraggableSheet>
      </View>

      <Sidebar visible={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <PayoutPromptModal
        visible={payoutPromptVisible}
        onAdd={() => {
          setPayoutPromptVisible(false);
          router.push("/payment?add=1");
        }}
        onClose={() => setPayoutPromptVisible(false)}
      />

      <TakeBreakModal
        visible={breakModalOpen}
        onClose={() => setBreakModalOpen(false)}
        onStartBreak={startBreak}
      />

      <LocationPermissionSheet
        visible={locationSheetVisible}
        onClose={handleLocationClose}
        onAllow={handleLocationAllow}
      />

      <RangeFilterSheet
        visible={rangeSheetVisible}
        initialKm={rangeKm}
        onClose={() => setRangeSheetVisible(false)}
        onSave={setRangeKm}
      />

      <Modal
        visible={rewardsOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setRewardsOpen(false)}>
        <Pressable style={styles.rewardsBackdrop} onPress={() => setRewardsOpen(false)}>
          <Pressable style={styles.rewardsCard} onPress={() => {}}>
            <View
              style={[
                styles.rewardsIcon,
                { backgroundColor: rewardsComplete ? "#E7F6EC" : Colors.pillBackground },
              ]}>
              <Ionicons
                name={rewardsComplete ? "checkmark-circle" : "gift-outline"}
                size={32}
                color={rewardsComplete ? Colors.success : Colors.primary}
              />
            </View>
            <Text style={styles.rewardsTitle}>
              {rewardsComplete ? "Rewards paid" : "Rewards inactive"}
            </Text>
            <Text style={styles.rewardsBody}>
              {rewardsComplete
                ? "Your referral rewards have been paid into your account. Check back for new reward opportunities."
                : "Your rewards are currently inactive as your referral has not been completed."}
            </Text>
            <Pressable style={styles.rewardsBtn} onPress={() => setRewardsOpen(false)}>
              <Text style={styles.rewardsBtnText}>Got it</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  topOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.sm,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: Spacing.md,
  },
  leftStack: {
    gap: Spacing.sm,
  },
  rightStack: {
    alignItems: "center",
    gap: Spacing.sm,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.white,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  // Floating recenter button: sits above the collapsed sheet (100) plus the
  // Go online CTA that floats over it (~12 offset + 56 tall), with a small gap.
  locateBtn: {
    position: "absolute",
    right: Spacing.xl,
    bottom: SHEET_COLLAPSED + 56 + Spacing.xl,
  },
  iconCircleActive: {
    backgroundColor: Colors.primary,
  },
  iconCircleDisabled: {
    opacity: 0.45,
  },
  earningsBadge: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: Spacing.xs,
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 10,
    borderRadius: Radius.pill,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  earningsValue: {
    fontFamily: Fonts.extraBold,
    fontSize: 16,
    color: Colors.black,
  },
  earningsLabel: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.mutedText,
  },
  sheetWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },
  cta: {
    height: 56,
    borderRadius: Radius.pill,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  ctaOnline: {
    backgroundColor: Colors.primary,
  },
  ctaOffline: {
    backgroundColor: "#F0F0F0",
  },
  ctaText: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.white,
    letterSpacing: 0.3,
  },
  ctaTextOffline: {
    color: Colors.black,
  },
  rewardsBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.xl,
  },
  rewardsCard: {
    width: "100%",
    maxWidth: 340,
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    alignItems: "center",
    gap: Spacing.sm,
  },
  rewardsIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.xs,
  },
  rewardsTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 20,
    color: Colors.black,
    textAlign: "center",
  },
  rewardsBody: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: Colors.mutedText,
    textAlign: "center",
  },
  rewardsBtn: {
    marginTop: Spacing.md,
    alignSelf: "stretch",
    height: 52,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  rewardsBtnText: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.white,
  },
});
