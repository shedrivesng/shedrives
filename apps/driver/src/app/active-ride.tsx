import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { cancelRide, completeRide, getRide, type Ride } from "@shedrives/api";
import { MapBackground } from "@shedrives/ui/components/map/map-background";
import { RoutePin } from "@shedrives/ui/components/map/route-pin";
import { RoutePolyline } from "@shedrives/ui/components/map/route-polyline";
import { VehicleMarker } from "@shedrives/ui/components/map/vehicle-marker";
import { useToast } from "@shedrives/ui/components/shared/toast";
import { Colors, Fonts, Radius, Spacing } from "@shedrives/ui/constants/theme";
import { formatDuration } from "@shedrives/ui/lib/format-duration";
import { bearingBetween, metresBetween } from "@shedrives/ui/lib/map-geo";

import { DirectionsListSheet } from "@/components/rides/directions-list-sheet";
import { EndRideModal } from "@/components/rides/end-ride-modal";
import { RiderDetailsSheet } from "@/components/rides/rider-details-sheet";
import { TurnDirectionsCard } from "@/components/rides/turn-directions-card";
import {
  DRIVER_HERE_KM,
  driveMinutes,
  getRouteWithSteps,
  haversineKm,
  openTurnByTurn,
  type LatLng,
  type TurnStep,
} from "@/lib/location";
import { getRideTypesCached, tierNameFrom } from "@/lib/ride-types-cache";
import { useDriverLocationPublisher } from "@/lib/use-driver-location-publisher";
import { useLiveLocation } from "@/lib/use-live-location";
import { useRiderCancelWatch } from "@/lib/use-rider-cancel-watch";

// Recompute directions from the live position (step 0 = next turn), throttled.
const ROUTE_REFRESH_MS = 15000;

export default function ActiveRideScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // Keep publishing the driver's live position so the rider tracks the car to
  // the drop-off.
  useDriverLocationPublisher(id, true);
  const [ride, setRide] = useState<Ride | null>(null);
  const [tier, setTier] = useState("Standard");
  const [routePts, setRoutePts] = useState<LatLng[] | null>(null);
  const [steps, setSteps] = useState<TurnStep[]>([]);
  const [revealTimedOut, setRevealTimedOut] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [directionsOpen, setDirectionsOpen] = useState(false);
  const [riderSheetOpen, setRiderSheetOpen] = useState(false);
  const [ending, setEnding] = useState(false);

  // The driver's REAL position drives the car marker + the map.
  const live = useLiveLocation();
  const toast = useToast();

  const dropoff = ride?.dropoff ?? "Drop-off";
  const firstName = (ride?.rider_name ?? "Rider").split(" ")[0];

  useEffect(() => {
    if (!id) return;
    getRide(id)
      .then((r) => setRide(r))
      .catch(() => {});
  }, [id]);

  useEffect(() => {
    if (!ride) return;
    getRideTypesCached()
      .then((list) => setTier(tierNameFrom(list, ride.ride_type)))
      .catch(() => {});
  }, [ride?.ride_type]);

  // If the rider cancels mid-trip, drop back to home with a heads-up.
  useRiderCancelWatch(
    id,
    useCallback(() => {
      router.replace("/(tabs)/home");
      toast.show({ message: "The rider cancelled this ride.", tone: "info" });
    }, [toast]),
  );

  const dropCoord: LatLng | null =
    ride?.dropoff_lat != null && ride?.dropoff_lng != null
      ? { latitude: ride.dropoff_lat, longitude: ride.dropoff_lng }
      : null;
  const pickupCoord: LatLng | null =
    ride?.pickup_lat != null && ride?.pickup_lng != null
      ? { latitude: ride.pickup_lat, longitude: ride.pickup_lng }
      : null;

  // Recompute the driver→drop-off route (with steps) from the live position,
  // throttled, so the directions card always shows the next maneuver.
  const lastFetch = useRef(0);
  useEffect(() => {
    if (!dropCoord || !live) return;
    const now = Date.now();
    if (steps.length > 0 && now - lastFetch.current < ROUTE_REFRESH_MS) return;
    lastFetch.current = now;
    let active = true;
    getRouteWithSteps(live, dropCoord).then(({ points, steps: st }) => {
      if (!active) return;
      if (points.length) setRoutePts(points);
      setSteps(st);
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    live?.latitude,
    live?.longitude,
    dropCoord?.latitude,
    dropCoord?.longitude,
  ]);

  // Hold a loader until the ride + a first GPS fix are ready (the map + route
  // draw underneath so they're already there when the loader lifts).
  useEffect(() => {
    const t = setTimeout(() => setRevealTimedOut(true), 6000);
    return () => clearTimeout(t);
  }, []);
  const ready = !!ride && (!!live || revealTimedOut);

  const carCoord = live ?? pickupCoord ?? dropCoord;

  // Point the car the way it's actually driving.
  const [heading, setHeading] = useState(0);
  const lastPos = useRef<LatLng | null>(null);
  useEffect(() => {
    if (!live) return;
    const prev = lastPos.current;
    if (prev && metresBetween(prev, live) >= 12)
      setHeading(bearingBetween(prev, live));
    lastPos.current = live;
  }, [live?.latitude, live?.longitude]);

  // Trim the route to what's still ahead of the driver.
  const remaining = useMemo<LatLng[] | null>(() => {
    const base = routePts ?? (live && dropCoord ? [live, dropCoord] : null);
    if (!base || base.length === 0) return null;
    if (!live) return base;
    let nearest = 0;
    let best = Infinity;
    for (let i = 0; i < base.length; i++) {
      const d = haversineKm(live, base[i]);
      if (d < best) {
        best = d;
        nearest = i;
      }
    }
    return [live, ...base.slice(nearest)];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    routePts,
    live?.latitude,
    live?.longitude,
    dropCoord?.latitude,
    dropCoord?.longitude,
  ]);

  const distToDropKm = live && dropCoord ? haversineKm(live, dropCoord) : null;
  const etaMin = distToDropKm != null ? driveMinutes(distToDropKm) : null;
  // Complete only unlocks once the driver has actually reached the drop-off.
  const atDropoff = distToDropKm != null && distToDropKm <= DRIVER_HERE_KM;

  const confirmEndRide = async () => {
    if (!id || ending) return;
    setEnding(true);
    try {
      // Fixed quoted fare: complete with the fare locked at booking — no meter.
      await completeRide(id);
    } catch {
      // even if the network blips, move on — the summary is informational
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setConfirmOpen(false);
    router.replace({
      pathname: "/ride-summary",
      params: { id: id ?? "", fare: String(ride?.fare ?? 0) },
    });
  };

  const cancelWithReason = async (reason: string) => {
    setRiderSheetOpen(false);
    if (id) {
      try {
        await cancelRide(id, reason);
      } catch {
        // best-effort; still leave the ride
      }
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    router.replace("/(tabs)/home");
    toast.show({ message: "Ride cancelled", tone: "info" });
  };

  const callRider = () => {
    if (!ride?.rider_phone) return;
    Haptics.selectionAsync();
    Linking.openURL(`tel:${ride.rider_phone}`);
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <MapBackground centerOn={carCoord} follow>
        {remaining ? <RoutePolyline coordinates={remaining} /> : null}
        {dropCoord ? (
          <RoutePin coordinate={dropCoord} variant="dropoff" />
        ) : null}
        {carCoord ? (
          <VehicleMarker
            coordinate={carCoord}
            heading={heading}
            size={56}
            label="In ride"
            source={require("@/assets/images/birdseye-car.png")}
          />
        ) : null}
      </MapBackground>

      {/* Turn-by-turn card to the drop-off */}
      <SafeAreaView
        edges={["top"]}
        pointerEvents="box-none"
        style={styles.topOverlay}>
        <TurnDirectionsCard
          step={steps[0] ?? null}
          destinationLabel={dropoff}
          onPress={() => setDirectionsOpen(true)}
        />
      </SafeAreaView>


      {/* Trip action card */}
      <SafeAreaView edges={["bottom"]} style={styles.bottomWrap}>
        <View style={styles.card}>
          {/* Navigation button - floating on top-right of the card */}
          <View style={styles.navBtnWrapper}>
            <Pressable
              style={({ pressed }) => [
                styles.navBtn,
                pressed && styles.navBtnPressed,
              ]}
              onPress={() => pickupCoord && openTurnByTurn(pickupCoord)}
              disabled={!pickupCoord}>
              <Ionicons name="locate-outline" size={20} color={Colors.white} />
              <Text style={styles.navText}>Navigate</Text>
            </Pressable>
          </View>

          <View style={styles.statusHeader}>
            <Ionicons name="time-outline" size={18} color={Colors.primary} />
            <Text style={styles.statusHeaderText}>
              {etaMin != null ? formatDuration(etaMin) : "—"}
              {distToDropKm != null ? ` · ${distToDropKm.toFixed(1)} km` : ""}
            </Text>
            <Text style={styles.statusSub} numberOfLines={1}>
              · Dropping off {firstName}
            </Text>
          </View>

          <View style={styles.contactRow}>
            <Pressable
              style={styles.circleBtn}
              onPress={() => router.push(`/chat/${id}`)}
              hitSlop={6}>
              <Ionicons
                name="chatbubble-ellipses"
                size={20}
                color={Colors.primary}
              />
            </Pressable>
            <Text style={styles.riderName} numberOfLines={1}>
              {firstName}
            </Text>
            <Pressable
              style={styles.circleBtn}
              onPress={() => setRiderSheetOpen(true)}
              hitSlop={6}>
              <Ionicons name="person" size={20} color={Colors.primary} />
            </Pressable>
          </View>

          <Pressable
            style={[
              styles.completeBtn,
              !atDropoff && styles.completeBtnDisabled,
            ]}
            onPress={() => setConfirmOpen(true)}
            disabled={!atDropoff}>
            <Ionicons name="checkmark-circle" size={18} color={Colors.white} />
            <Text style={styles.completeText}>
              {atDropoff ? "Complete trip" : "Complete at drop-off"}
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>

      <DirectionsListSheet
        visible={directionsOpen}
        steps={steps}
        destinationLabel={dropoff}
        onClose={() => setDirectionsOpen(false)}
      />

      <RiderDetailsSheet
        visible={riderSheetOpen}
        riderName={ride?.rider_name ?? "Rider"}
        avatarUrl={ride?.rider_avatar_url}
        tier={tier}
        payment={ride?.payment_method === "transfer" ? "Bank transfer" : "Cash"}
        phone={ride?.rider_phone}
        onCall={callRider}
        onCancelWithReason={cancelWithReason}
        onClose={() => setRiderSheetOpen(false)}
      />

      <EndRideModal
        visible={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onEnd={confirmEndRide}
      />

      {!ready ? (
        <View style={styles.loaderOverlay}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loaderText}>Starting your trip…</Text>
        </View>
      ) : null}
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
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
  },
  bottomWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: Spacing.lg,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    paddingTop: Spacing.xl + Spacing.md, // Add extra top padding to accommodate the floating button
    marginBottom: Spacing.md,
    gap: Spacing.lg,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
    position: "relative", // Important for absolute positioning context
  },

  navBtnWrapper: {
    position: "absolute",
    top: -50, 
    right: Spacing.sm,
    zIndex: 1,
  },

  navText: {
    fontFamily: Fonts.bold,
    fontSize: 13,
    color: Colors.white,
  },

  navBtn: {
    flexDirection: 'row',
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    padding: Spacing.sm,
    gap: Spacing.sm,
    // width: 40,
    // height: 40,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },

  navBtnPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.95 }],
  },
  statusHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  statusHeaderText: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  statusSub: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.mutedText,
  },
  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.md,
  },
  circleBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.pillBackground,
    alignItems: "center",
    justifyContent: "center",
  },
  riderName: {
    flex: 1,
    textAlign: "center",
    fontFamily: Fonts.extraBold,
    fontSize: 18,
    color: Colors.black,
  },
  completeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    height: 54,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
  },
  completeBtnDisabled: {
    backgroundColor: "#D9D9D9",
  },
  completeText: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.white,
    letterSpacing: 0.3,
  },
  loaderOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.white,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.md,
    zIndex: 10,
  },
  loaderText: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.mutedText,
  },
});
