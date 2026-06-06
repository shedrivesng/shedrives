import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { MapBackground } from "@shedrives/ui/components/map/map-background";
import { DraggableSheet } from "@shedrives/ui/components/shared/draggable-sheet";
import { MapSosButton } from "@shedrives/ui/components/shared/map-sos-button";
import { Colors, Fonts, Radius, Spacing } from "@shedrives/ui/constants/theme";

import { AlertCard } from "@/components/home/alert-card";
import { DriverMetricCard } from "@/components/home/driver-metric-card";
import { LocationPermissionSheet } from "@/components/home/location-permission-sheet";
import { RangeFilterSheet } from "@/components/home/range-filter-sheet";
import { RangePinButton } from "@/components/home/range-pin-button";
import { Sidebar } from "@/components/home/sidebar";
import { TakeBreakModal } from "@/components/home/take-break-modal";
import { referralProgram, subscribedCount } from "@/data/referrals";

const SHEET_COLLAPSED = 100;
const SHEET_EXPANDED = 360;

const TODAY_EARNINGS = "₦0.00";

// Module-scoped so the first-run location prompt shows only once per app
// session — it can also be triggered from the Rides screen if access is denied.
let locationPromptShown = false;

export default function DriverHomeTab() {
  const [online, setOnline] = useState(false);
  const [onBreak, setOnBreak] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [breakModalOpen, setBreakModalOpen] = useState(false);
  const [locationSheetVisible, setLocationSheetVisible] = useState(false);
  const [rangeKm, setRangeKm] = useState(2);
  const [rangeSheetVisible, setRangeSheetVisible] = useState(false);
  const [rewardsOpen, setRewardsOpen] = useState(false);

  // Rewards unlock once the referral goal is met (see /refer-drivers).
  const rewardsComplete = subscribedCount() >= referralProgram.required;

  useEffect(() => {
    // Show the location permission sheet once on first load after onboarding.
    if (!locationPromptShown) {
      locationPromptShown = true;
      const timer = setTimeout(() => {
        setLocationSheetVisible(true);
      }, 300); // Small delay to allow screen to render first
      return () => clearTimeout(timer);
    }
  }, []);

  const toggleOnline = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setOnline((v) => !v);
  }, []);

  const openSidebar = useCallback(() => {
    Haptics.selectionAsync();
    setSidebarOpen(true);
  }, []);

  const openRangeSheet = useCallback(() => {
    Haptics.selectionAsync();
    setRangeSheetVisible(true);
  }, []);

  const openBreakModal = useCallback(() => {
    Haptics.selectionAsync();
    setBreakModalOpen(true);
  }, []);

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
    // TODO: Request actual location permission here using expo-location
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

      <MapBackground />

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
              style={[styles.iconCircle, onBreak && styles.iconCircleActive]}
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
            <Text style={styles.earningsValue}>{TODAY_EARNINGS}</Text>
            <Text style={styles.earningsLabel}>Today</Text>
          </Pressable>

          <View style={styles.rightStack}>
            <MapSosButton />
            <RangePinButton rangeKm={rangeKm} onPress={openRangeSheet} />
          </View>
        </View>
      </SafeAreaView>

      <View style={styles.sheetWrap} pointerEvents="box-none">
        <DraggableSheet
          collapsedHeight={SHEET_COLLAPSED}
          expandedHeight={SHEET_EXPANDED}
          aboveContent={goOnlineCta}>
          <AlertCard
            icon="alert"
            title="Cash rides at risk"
            subtitle="Make a payment to avoid losing access"
            tone="warning"
            onPress={() => router.push("/payment")}
          />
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
  iconCircleActive: {
    backgroundColor: Colors.primary,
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
