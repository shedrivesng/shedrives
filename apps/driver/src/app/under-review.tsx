import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useState } from "react";
import { ActivityIndicator, BackHandler, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getMyProfile, type Profile } from "@shedrives/api";
import { Colors, Fonts, Radius, Spacing } from "@shedrives/ui/constants/theme";

// Inspector WhatsApp line — replace with the real number when available.
const INSPECTOR_WHATSAPP = "2349048423033";

type WallState = "pending" | "rejected" | "deactivated";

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
        <ActivityIndicator color={Colors.primary} />
      </SafeAreaView>
    );
  }

  const reason =
    state === "deactivated" ? profile?.deactivation_reason : state === "rejected" ? profile?.rejection_reason : null;

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <StatusBar style="dark" />

      <View style={styles.content}>
        {state === "pending" ? (
          <>
            <View style={styles.badge}>
              <Ionicons name="shield-checkmark-outline" size={44} color={Colors.primary} />
            </View>
            <Text style={styles.title}>Your profile is under review</Text>
            <Text style={styles.body}>
              Thanks for signing up! One of our inspectors will verify your account
              within <Text style={styles.bold}>24 hours</Text>. You&apos;ll be able
              to start driving as soon as you&apos;re approved.
            </Text>
            <View style={styles.timeRow}>
              <Ionicons name="time-outline" size={16} color={Colors.mutedText} />
              <Text style={styles.timeText}>Verification usually takes up to 24 hours</Text>
            </View>
          </>
        ) : (
          <>
            <View style={styles.badgeDanger}>
              <Ionicons
                name={state === "deactivated" ? "ban-outline" : "close-circle-outline"}
                size={44}
                color={Colors.danger}
              />
            </View>
            <Text style={styles.title}>
              {state === "deactivated"
                ? "Your account is deactivated"
                : "Your verification was declined"}
            </Text>
            <Text style={styles.body}>
              {state === "deactivated"
                ? "An inspector has deactivated your account, so you can't take rides right now. See the reason below and reach out to get reactivated."
                : "An inspector reviewed your details and couldn't approve your account yet. See the reason below, then contact us to put it right."}
            </Text>
            {reason ? (
              <View style={styles.reasonCard}>
                <Text style={styles.reasonLabel}>Reason</Text>
                <Text style={styles.reasonText}>{reason}</Text>
              </View>
            ) : null}
          </>
        )}
      </View>

      <View style={styles.footer}>
        <Text style={styles.helpLabel}>Need to reach us?</Text>
        <Pressable
          onPress={messageInspector}
          style={({ pressed }) => [styles.waBtn, pressed && styles.pressed]}>
          <Ionicons name="logo-whatsapp" size={20} color="#25D366" />
          <Text style={styles.waText}>Message an inspector on WhatsApp</Text>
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
  badgeDanger: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: "#FDECEC",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.sm,
  },
  reasonCard: {
    alignSelf: "stretch",
    marginTop: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    backgroundColor: "#FDECEC",
    borderWidth: 1,
    borderColor: "#F5C2C2",
    gap: 4,
  },
  reasonLabel: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    color: Colors.danger,
  },
  reasonText: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.black,
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.xl,
    gap: Spacing.md,
  },
  badge: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: Colors.pillBackground,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.sm,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 24,
    color: Colors.black,
    textAlign: "center",
  },
  body: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.mutedText,
    textAlign: "center",
  },
  bold: {
    fontFamily: Fonts.bold,
    color: Colors.black,
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    backgroundColor: Colors.lightGray,
  },
  timeText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.mutedText,
  },
  footer: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.md,
    gap: Spacing.sm,
    alignItems: "center",
  },
  helpLabel: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.mutedText,
  },
  waBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    alignSelf: "stretch",
    height: 54,
  },
  waText: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: '#25D366',
  },
  pressed: {
    opacity: 0.85,
  },
});
