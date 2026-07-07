import { Image } from "expo-image";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// import { ContactSupportLink } from "@shedrives/ui/components/shared/contact-support-link";
import { PrimaryButton } from "@shedrives/ui/components/ui/primary-button";
import { Colors, Fonts, Radius, Spacing } from "@shedrives/ui/constants/theme";

export default function WelcomeScreen() {
  const { height } = useWindowDimensions();

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <Image
        source={require("@/assets/images/driver-onboarding.webp")}
        style={[styles.hero, { height: height * 0.70 }]}
        contentFit="cover"
      />

      <SafeAreaView edges={["bottom"]} style={styles.sheet}>
        <View style={styles.card}>
          <Text style={styles.logoText}>
            <Text style={styles.logoTextPink}>SHE</Text>
            <Text style={styles.logoTextBlack}>DRIVES</Text>
            <Text style={styles.logoTextDriver}> Driver</Text>
          </Text>
          <Text style={styles.description}>
            Drive with SheDrives.{"\n"}
            Earn extra money driving.
          </Text>
        </View>

        <View style={styles.ctaWrap}>
          <PrimaryButton
            label="Sign up"
            onPress={() => router.push("/sign-up")}
          />
          <PrimaryButton
            label="Login"
            variant="secondary"
            onPress={() => router.push("/login")}
          />
        </View>

        {/* <ContactSupportLink /> */}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  hero: {
    width: "100%",
  },
  sheet: {
    marginTop: -Spacing.xl,
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
    gap: Spacing.lg,
  },
  card: {
    alignItems: "center",
    gap: Spacing.sm,
  },
  logoText: {
    fontFamily: Fonts.extraBold,
    fontSize: 20,
  },
  logoTextPink: {
    color: Colors.primary,
  },
  logoTextBlack: {
    color: Colors.black,
  },
  logoTextDriver: {
    color: Colors.mutedText,
    fontFamily: Fonts.medium,
    fontSize: 20,
    marginLeft: 5,
  },
  description: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.black,
    textAlign: "center",
    marginTop: Spacing.md,
  },
  ctaWrap: {
    gap: Spacing.lg,
    marginTop: Spacing.md,
    // paddingBottom: Spacing.md,
  },
});

