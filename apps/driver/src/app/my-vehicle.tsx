import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getMyVehicle, type MyVehicle } from "@shedrives/api";
import { EmptyState } from "@shedrives/ui/components/ui/empty-state";
import { ScreenHeader } from "@shedrives/ui/components/shared/screen-header";
import { Colors, Fonts, Radius, Spacing } from "@shedrives/ui/constants/theme";

// One read-only detail row (label left, value right).
function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

export default function MyVehicleScreen() {
  const [vehicle, setVehicle] = useState<MyVehicle | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setVehicle(await getMyVehicle());
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoading(true);
      load().finally(() => {
        if (active) setLoading(false);
      });
      return () => {
        active = false;
      };
    }, [load]),
  );

  const title = vehicle
    ? [vehicle.manufacturer, vehicle.model].filter(Boolean).join(" ").trim()
    : "";

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <SafeAreaView edges={["top"]}>
        <ScreenHeader title="My Vehicle" onBack={() => router.back()} />
      </SafeAreaView>

      {loading ? (
        <View style={styles.centerFill}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : !vehicle ? (
        <View style={styles.centerFill}>
          <EmptyState
            icon="car-outline"
            title="No vehicle on file"
            body="Your registered vehicle will show up here once your details are saved."
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}>
          {/* Summary card */}
          <View style={styles.hero}>
            <View style={styles.heroIcon}>
              <Ionicons name="car-sport" size={26} color={Colors.primary} />
            </View>
            <View style={styles.heroText}>
              <Text style={styles.heroTitle} numberOfLines={1}>
                {title || "Your vehicle"}
              </Text>
              <Text style={styles.heroSubtitle} numberOfLines={1}>
                {[vehicle.year ? String(vehicle.year) : null, vehicle.color]
                  .filter(Boolean)
                  .join(" · ") || "Registered vehicle"}
              </Text>
            </View>
            {vehicle.plate ? (
              <View style={styles.plate}>
                <Text style={styles.plateText}>{vehicle.plate}</Text>
              </View>
            ) : null}
          </View>

          {/* Details */}
          <View style={styles.card}>
            <DetailRow label="Manufacturer" value={vehicle.manufacturer || "—"} />
            <View style={styles.rowDivider} />
            <DetailRow label="Model" value={vehicle.model || "—"} />
            <View style={styles.rowDivider} />
            <DetailRow label="Year" value={vehicle.year ? String(vehicle.year) : "—"} />
            <View style={styles.rowDivider} />
            <DetailRow label="Colour" value={vehicle.color || "—"} />
            <View style={styles.rowDivider} />
            <DetailRow label="Plate number" value={vehicle.plate || "—"} />
          </View>

          {/* Read-only footer */}
          <View style={styles.note}>
            <Ionicons name="lock-closed-outline" size={15} color={Colors.mutedText} />
            <Text style={styles.noteText}>
              These details are on file with SheDrives. To change your vehicle,
              contact support.
            </Text>
          </View>
        </ScrollView>
      )}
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
  scroll: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
    gap: Spacing.lg,
  },
  hero: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.lg,
    padding: Spacing.md,
  },
  heroIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.pillBackground,
  },
  heroText: {
    flex: 1,
    gap: 2,
  },
  heroTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 18,
    color: Colors.black,
  },
  heroSubtitle: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.mutedText,
  },
  plate: {
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    backgroundColor: Colors.white,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
  },
  plateText: {
    fontFamily: Fonts.bold,
    fontSize: 13,
    letterSpacing: 1,
    color: Colors.black,
  },
  card: {
    borderWidth: 1,
    borderColor: "#f0f0f0",
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.md,
    paddingVertical: 14,
  },
  detailLabel: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.mutedText,
  },
  detailValue: {
    flex: 1,
    textAlign: "right",
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.black,
  },
  rowDivider: {
    height: 1,
    backgroundColor: "#f5f5f5",
  },
  note: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xs,
  },
  noteText: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.mutedText,
  },
});
