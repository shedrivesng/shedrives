import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useState } from "react";
import { ActivityIndicator, BackHandler, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getMyProfile, type Profile } from "@shedrives/api";
import { Colors, Fonts, Radius, Spacing } from "@shedrives/ui/constants/theme";

// Inspector WhatsApp line — replace with the real number when available.
const INSPECTOR_WHATSAPP = "2349048423033";

// Soft danger tints (no theme token for these — kept local, paired with
// Colors.danger so the rejected/deactivated states read clearly without leaving
// the brand's neutral surface elsewhere).
const DANGER_TINT = "#fdecec";
const DANGER_BORDER = "#f5c2c2";

type WallState = "pending" | "rejected" | "deactivated";

// Per-state copy + iconography, so the JSX below stays a single shared layout.
const WALL = {
  pending: {
    icon: "hourglass-outline" as const,
    title: "Verification in progress",
    body: () => (
      <>
        We&apos;re reviewing your application. Our team will verify your account
        within <Text style={styles.highlight}>24 hours</Text>, and you&apos;ll be
        notified as soon as you&apos;re approved.
      </>
    ),
  },
  rejected: {
    icon: "alert-circle-outline" as const,
    title: "Verification declined",
    body: () => (
      <>
        We couldn&apos;t verify your account with the details provided. Review the
        reason below, update your application, and resubmit for another review.
      </>
    ),
  },
  deactivated: {
    icon: "ban-outline" as const,
    title: "Account deactivated",
    body: () => (
      <>
        Your account has been deactivated, so you can&apos;t take rides right now.
        If you think this is a mistake, reach out and we&apos;ll help put it right.
      </>
    ),
  },
};

// Work out which wall to show from the profile an inspector controls. A
// deactivation (is_active=false) takes precedence over everything; otherwise a
// 'rejected' verification, otherwise the default "under review" state.
function wallStateFor(profile: Profile | null): WallState {
  if (profile?.is_active === false) return "deactivated";
  if (profile?.verification_status === "rejected") return "rejected";
  return "pending";
}

export default function UnderReviewScreen() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  // Block the Android hardware back button — the driver can't leave this wall
  // until an inspector clears the account. Re-fetch the profile on every focus
  // so a fresh approval/rejection/deactivation shows up without a cold start.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => true);
      let active = true;
      getMyProfile()
        .then((p) => active && setProfile(p))
        .catch(() => undefined)
        .finally(() => active && setLoading(false));
      return () => {
        active = false;
        sub.remove();
      };
    }, [])
  );

  const state = wallStateFor(profile);
  const danger = state !== "pending";

  const messageInspector = () => {
    const text = encodeURIComponent(
      state === "deactivated"
        ? "Hi, my SheDrives driver account has been deactivated and I'd like to understand why and how to reactivate it."
        : state === "rejected"
          ? "Hi, my SheDrives driver verification was declined and I'd like to know what I need to fix."
          : "Hi, I just finished my SheDrives driver onboarding and would like an update on my verification."
    );
    Linking.openURL(`https://wa.me/${INSPECTOR_WHATSAPP}?text=${text}`).catch(
      () => undefined
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.root, styles.center]} edges={["top", "bottom"]}>
        <StatusBar style="dark" />
        <ActivityIndicator color={Colors.primary} size="large" />
      </SafeAreaView>
    );
  }

  const copy = WALL[state];
  const reason =
    state === "deactivated"
      ? profile?.deactivation_reason
      : state === "rejected"
        ? profile?.rejection_reason
        : null;

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <StatusBar style="dark" />

      <View style={styles.content}>
        <View style={[styles.iconCircle, danger && styles.iconCircleDanger]}>
          <Ionicons
            name={copy.icon}
            size={46}
            color={danger ? Colors.danger : Colors.primary}
          />
        </View>

        <Text style={[styles.title, danger && styles.titleDanger]}>{copy.title}</Text>
        <View style={[styles.divider, danger && styles.dividerDanger]} />
        <Text style={styles.body}>{copy.body()}</Text>

        {state === "pending" ? (
          <View style={styles.infoPill}>
            <Ionicons name="time-outline" size={18} color={Colors.primary} />
            <Text style={styles.infoText}>Usually verified within 24 hours</Text>
          </View>
        ) : reason ? (
          <View style={styles.reasonCard}>
            <View style={styles.reasonHeader}>
              <Ionicons name="information-circle" size={16} color={Colors.danger} />
              <Text style={styles.reasonLabel}>
                {state === "deactivated" ? "Reason for deactivation" : "Reason for decline"}
              </Text>
            </View>
            <Text style={styles.reasonText}>{reason}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.footer}>
        {state === "rejected" && (
          <Pressable
            onPress={() => router.replace("/kyc")}
            style={({ pressed }) => [styles.btn, styles.btnPrimary, pressed && styles.pressed]}>
            <Ionicons name="refresh" size={19} color={Colors.white} />
            <Text style={styles.btnPrimaryText}>Update &amp; resubmit</Text>
          </Pressable>
        )}

        <Pressable
          onPress={messageInspector}
          style={({ pressed }) => [
            styles.btn,
            state === "rejected" ? styles.btnSecondary : styles.btnPrimary,
            pressed && styles.pressed,
          ]}>
          <Ionicons
            name="chatbubble-ellipses-outline"
            size={19}
            color={state === "rejected" ? Colors.primary : Colors.white}
          />
          <Text style={state === "rejected" ? styles.btnSecondaryText : styles.btnPrimaryText}>
            Message an inspector
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.xxl,
    gap: Spacing.md,
  },
  iconCircle: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: Colors.pillBackground,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.xs,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 3,
  },
  iconCircleDanger: {
    backgroundColor: DANGER_TINT,
    shadowColor: Colors.danger,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 25,
    color: Colors.darkGray,
    textAlign: "center",
    lineHeight: 32,
  },
  titleDanger: {
    color: Colors.danger,
  },
  divider: {
    width: 44,
    height: 3,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    marginVertical: Spacing.xs,
  },
  dividerDanger: {
    backgroundColor: Colors.danger,
  },
  body: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 20,
    color: Colors.mutedText,
    textAlign: "center",
    maxWidth: 320,
  },
  highlight: {
    fontFamily: Fonts.bold,
    color: Colors.primary,
  },
  infoPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginTop: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: Radius.pill,
    backgroundColor: Colors.pillBackground,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
  },
  infoText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13.5,
    color: Colors.primaryDark,
  },
  reasonCard: {
    alignSelf: "stretch",
    marginTop: Spacing.sm,
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    backgroundColor: DANGER_TINT,
    borderWidth: 1,
    borderColor: DANGER_BORDER,
    gap: Spacing.xs,
  },
  reasonHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  reasonLabel: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: Colors.danger,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  reasonText: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    lineHeight: 21,
    color: Colors.darkGray,
  },
  footer: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xl,
    paddingTop: Spacing.lg,
    gap: Spacing.md,
  },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    height: 54,
    borderRadius: Radius.lg,
  },
  btnPrimary: {
    backgroundColor: Colors.primary,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 4,
  },
  btnPrimaryText: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.white,
  },
  btnSecondary: {
    backgroundColor: Colors.white,
    borderWidth: 1.5,
    borderColor: Colors.inputBorder,
  },
  btnSecondaryText: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.primary,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
});
