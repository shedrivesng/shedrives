import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { MapBackground } from "@shedrives/ui/components/map/map-background";
import { DraggableSheet } from "@shedrives/ui/components/shared/draggable-sheet";
import { MapSosButton } from "@shedrives/ui/components/shared/map-sos-button";
import { Colors, Fonts, Radius, Spacing } from "@shedrives/ui/constants/theme";

import { AlertCard } from "@/components/home/alert-card";
import { DriverMetricCard } from "@/components/home/driver-metric-card";
import { LocationPermissionSheet } from "@/components/home/location-permission-sheet";
import { RangePinButton } from "@/components/home/range-pin-button";
import { Sidebar } from "@/components/home/sidebar";
import { TakeBreakModal } from "@/components/home/take-break-modal";
import { driverSidebarStats } from "@/data/sidebar";

const SHEET_COLLAPSED = 100;
const SHEET_EXPANDED = 450;

const TODAY_EARNINGS = "₦0.00";

export default function DriverHomeTab() {
  const [online, setOnline] = useState(false);
  const [onBreak, setOnBreak] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [breakModalOpen, setBreakModalOpen] = useState(false);
  const [locationSheetVisible, setLocationSheetVisible] = useState(false);
  const [rangeKm] = useState(2);
  const hasShownLocationSheet = useRef(false);

  useEffect(() => {
    // Show location permission sheet on first load after onboarding
    if (!hasShownLocationSheet.current) {
      hasShownLocationSheet.current = true;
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
            <RangePinButton rangeKm={rangeKm} />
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
          />
          <AlertCard
            icon="gift"
            title="Earn extra earnings up to ₦20,000"
            subtitle="Invite friends to drive"
            tone="reward"
          />

          <View style={styles.metricRow}>
            <DriverMetricCard
              label="Rewards"
              value="Inactive"
              locked
              badge="Increase scores"
              badgeTone="warning"
            />
            <DriverMetricCard
              label="Driver score"
              value={driverSidebarStats.driverScore.value}
              badge="Warning"
              badgeTone="danger"
            />
          </View>

          <View style={styles.metricRow}>
            <DriverMetricCard
              label="Star rating"
              value={`★ ${driverSidebarStats.starRating}`}
            />
            <DriverMetricCard
              label="Acceptance rate"
              value={driverSidebarStats.acceptanceRate}
            />
          </View>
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
  metricRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
});
