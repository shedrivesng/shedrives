import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getMyVehicle, getSignedDocUrls, type MyVehicle } from "@shedrives/api";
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

// A single document/photo tile. Tries to render the signed image; if it can't
// (e.g. the asset is a PDF, or the signing endpoint isn't live yet) it falls
// back to a document icon. Tapping opens the full asset in the browser.
function DocTile({ url }: { url: string | undefined }) {
  const [failed, setFailed] = useState(false);
  if (!url) {
    return (
      <View style={[styles.tile, styles.tileFallback]}>
        <Ionicons name="image-outline" size={22} color={Colors.mutedText} />
      </View>
    );
  }
  return (
    <Pressable style={styles.tile} onPress={() => Linking.openURL(url)}>
      {failed ? (
        <View style={styles.tileFallback}>
          <Ionicons name="document-text-outline" size={22} color={Colors.mutedText} />
          <Text style={styles.tileFallbackText}>View</Text>
        </View>
      ) : (
        <Image
          source={{ uri: url }}
          style={styles.tileImage}
          contentFit="cover"
          onError={() => setFailed(true)}
        />
      )}
    </Pressable>
  );
}

// A titled grid of photo/document tiles. Renders nothing when there's nothing
// on file, so empty sections don't leave a bare heading.
function PhotoSection({
  title,
  ids,
  urls,
}: {
  title: string;
  ids: string[];
  urls: Record<string, string>;
}) {
  if (ids.length === 0) return null;
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.tileGrid}>
        {ids.map((id, i) => (
          <DocTile key={`${id}-${i}`} url={urls[id]} />
        ))}
      </View>
    </View>
  );
}

export default function MyVehicleScreen() {
  const [vehicle, setVehicle] = useState<MyVehicle | null>(null);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const v = await getMyVehicle();
    setVehicle(v);
    // Sign every private photo/document in one round-trip. Failure (endpoint not
    // deployed) leaves urls empty and the tiles fall back — never a broken page.
    if (v) {
      const ids = [
        ...(v.exterior_photos ?? []),
        ...(v.interior_photos ?? []),
        ...(v.vehicle_license_docs ?? []),
      ].filter(Boolean);
      try {
        setUrls(await getSignedDocUrls(ids));
      } catch {
        setUrls({});
      }
    }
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

  const exterior = vehicle?.exterior_photos ?? [];
  const interior = vehicle?.interior_photos ?? [];
  const license = vehicle?.vehicle_license_docs ?? [];
  const hasPhotos = exterior.length + interior.length + license.length > 0;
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

          {/* Photos / documents */}
          {hasPhotos ? (
            <>
              <PhotoSection title="Exterior" ids={exterior} urls={urls} />
              <PhotoSection title="Interior" ids={interior} urls={urls} />
              <PhotoSection title="Vehicle documents" ids={license} urls={urls} />
            </>
          ) : null}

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
  section: {
    gap: Spacing.sm,
  },
  sectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  tileGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  tile: {
    width: 96,
    height: 96,
    borderRadius: Radius.md,
    overflow: "hidden",
    backgroundColor: Colors.lightGray,
  },
  tileImage: {
    width: "100%",
    height: "100%",
  },
  tileFallback: {
    flex: 1,
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  tileFallbackText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    color: Colors.mutedText,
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
