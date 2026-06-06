import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback } from "react";
import { BackHandler, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Colors, Fonts, Radius, Spacing } from "@shedrives/ui/constants/theme";

// Inspector WhatsApp line — replace with the real number when available.
const INSPECTOR_WHATSAPP = "2348147388169";

export default function UnderReviewScreen() {
  // Block the Android hardware back button — the driver can't leave this wall
  // until an inspector approves the account (handled on the backend later).
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => true);
      return () => sub.remove();
    }, [])
  );

  const messageInspector = () => {
    const text = encodeURIComponent(
      "Hi, I just finished my SheDrives driver onboarding and would like an update on my verification."
    );
    Linking.openURL(`https://wa.me/${INSPECTOR_WHATSAPP}?text=${text}`).catch(
      () => undefined
    );
  };

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <StatusBar style="dark" />

      <View style={styles.content}>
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
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    borderColor: "#25D366",
    backgroundColor: Colors.white,
  },
  waText: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  pressed: {
    opacity: 0.85,
  },
});
