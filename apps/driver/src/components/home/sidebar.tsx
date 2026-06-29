import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router, type Href } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  getDriverScore,
  getMyProfile,
  getMyRideType,
  signOut,
  type Profile,
  type RideType,
} from "@shedrives/api";
import { setTrustedContacts } from "@shedrives/ui/lib/trusted-contacts";
import { Colors, Fonts, Radius, Spacing } from "@shedrives/ui/constants/theme";
import { useEmailVerification } from "@shedrives/ui/lib/email-verification";

import { profileMenu, type ProfileMenuEntry } from "@/data/profile";

const SIDEBAR_WIDTH = Math.min(Dimensions.get("window").width * 0.84, 360);

type Props = {
  visible: boolean;
  onClose: () => void;
};

export function Sidebar({ visible, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const translateX = useRef(new Animated.Value(-SIDEBAR_WIDTH)).current;

  // Use a stable fixed padding to ensure consistent spacing from the top.
  // This prevents jumping when the modal's safe-area context changes during animation.
  const paddingTop = Spacing.xl + Spacing.lg; // Fixed padding, no longer dependent on insets
  const paddingBottom = Math.max(insets.bottom, Spacing.lg);

  useEffect(() => {
    Animated.spring(translateX, {
      toValue: visible ? 0 : -SIDEBAR_WIDTH,
      useNativeDriver: true,
      bounciness: 2,
      speed: 16,
    }).start();
  }, [visible, translateX]);

  const navigate = (entry: ProfileMenuEntry) => {
    onClose();
    if (entry.route) {
      setTimeout(() => router.push(entry.route as Href), 80);
    }
  };

  // Load the real driver profile + score each time the sidebar opens so edits to
  // the name/avatar on Personal Info show up here too, and the score card matches
  // the Driver Score detail screen instead of showing demo data.
  const [profile, setProfile] = useState<Profile | null>(null);
  const [rideType, setRideType] = useState<RideType | null>(null);
  const [scoreValue, setScoreValue] = useState<number | null>(null);
  const [completionRate, setCompletionRate] = useState<number | null>(null);
  useEffect(() => {
    if (!visible) return;
    let active = true;
    getMyProfile()
      .then((p) => {
        if (active) setProfile(p);
      })
      .catch(() => {});
    getMyRideType()
      .then((rt) => {
        if (active) setRideType(rt);
      })
      .catch(() => {});
    getDriverScore()
      .then((s) => {
        if (!active) return;
        setScoreValue(s.value);
        setCompletionRate(s.factors.find((f) => f.id === "completion")?.percent ?? 0);
      })
      .catch(() => {
        if (!active) return;
        setScoreValue(0);
        setCompletionRate(0);
      });
    return () => {
      active = false;
    };
  }, [visible]);

  const isVerified = profile?.verification_status === "verified";
  const displayName = profile?.full_name || "Driver";
  const [rideInfoOpen, setRideInfoOpen] = useState(false);

  // Reset the shared email-verification state on logout so the next account
  // doesn't briefly inherit this driver's email/verified flag.
  const { setEmail, setVerified } = useEmailVerification();

  const navigateTo = (route: string) => {
    onClose();
    setTimeout(() => router.push(route as Href), 80);
  };

  const openProfile = () => {
    onClose();
    setTimeout(() => router.push("/personal-info" as Href), 80);
  };

  const doLogout = async () => {
    onClose();
    try {
      await signOut();
    } catch {
      // Even if the network call fails, the local session is cleared.
    }
    // Clear cached profile-derived state so the next sign-in starts fresh.
    setProfile(null);
    setEmail("");
    setVerified(false);
    setTrustedContacts([]); // don't leak this driver's SOS contacts into the next session
    router.replace("/welcome" as Href);
  };

  const handleLogout = () => {
    Alert.alert("Log out", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Log out", style: "destructive", onPress: doLogout },
    ]);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Animated.View
          style={[styles.panel, { transform: [{ translateX }] }]}
          onStartShouldSetResponder={() => true}>
          <ScrollView
            style={styles.safe}
            contentContainerStyle={[
              styles.content,
              { paddingTop, paddingBottom },
            ]}
            showsVerticalScrollIndicator={false}>
            <Pressable style={styles.header} onPress={openProfile}>
              {profile?.avatar_url ? (
                <Image
                  source={{ uri: profile.avatar_url }}
                  style={styles.avatar}
                  contentFit="cover"
                />
              ) : (
                <View style={[styles.avatar, styles.avatarFallback]}>
                  <Ionicons name="person" size={26} color={Colors.primary} />
                </View>
              )}
              <View style={styles.headerText}>
                <Text style={styles.name}>{displayName}</Text>
                <View style={styles.rewardsRow}>
                  <Ionicons
                    name={isVerified ? "checkmark-circle" : "time-outline"}
                    size={13}
                    color={isVerified ? Colors.success : "#d97706"}
                  />
                  <Text
                    style={[
                      styles.rewardsText,
                      { color: isVerified ? Colors.success : "#d97706" },
                    ]}>
                    {isVerified ? "Verified" : "Under review"}
                  </Text>
                  <Ionicons
                    name="chevron-forward"
                    size={14}
                    color={Colors.mutedText}
                  />
                </View>
              </View>
            </Pressable>

            <View style={styles.statsRow}>
              <Pressable
                style={styles.statCard}
                onPress={() => navigateTo('/driver-score')}>
                <Text style={styles.statValueDanger}>
                  {scoreValue == null ? "0" : `${scoreValue}%`}
                </Text>
                <View style={styles.statLabelRow}>
                  <Text style={styles.statLabel}>Driver score</Text>
                  <Ionicons
                    name="chevron-forward"
                    size={14}
                    color={Colors.mutedText}
                  />
                </View>
              </Pressable>
              <Pressable
                style={styles.statCard}
                onPress={() => navigateTo('/star-rating')}>
                <Text style={styles.statValue}>
                  {(profile?.rating ?? 0).toFixed(1)}
                </Text>
                <View style={styles.statLabelRow}>
                  <Text style={styles.statLabel}>Star rating</Text>
                  <Ionicons
                    name="chevron-forward"
                    size={14}
                    color={Colors.mutedText}
                  />
                </View>
              </Pressable>
            </View>

            <Pressable
              style={styles.statCardWide}
              onPress={() => navigateTo('/driver-score')}>
              <Text style={styles.statValue}>
                {completionRate == null ? "0%" : `${completionRate}%`}
              </Text>
              <View style={styles.statLabelRow}>
                <Text style={styles.statLabel}>Completion rate</Text>
                <Ionicons
                  name="chevron-forward"
                  size={14}
                  color={Colors.mutedText}
                />
              </View>
            </Pressable>

            <View style={styles.statCardWide}>
              <View style={styles.rideTypeRow}>
                <View style={styles.rideTypeInfo}>
                  <Text style={styles.statValue}>
                    {rideType?.name ?? "Unassigned"}
                  </Text>
                  {/* <Text style={styles.statLabel}>Ride type</Text> */}
                </View>
                <Pressable
                  onPress={() => setRideInfoOpen((o) => !o)}
                  hitSlop={10}
                  style={styles.infoBtn}>
                  <Ionicons
                    name="information-circle-outline"
                    size={22}
                    color={rideInfoOpen ? Colors.primary : Colors.mutedText}
                  />
                </Pressable>
              </View>
              {rideInfoOpen ? (
                <View style={styles.tooltip}>
                  <Text style={styles.tooltipText}>
                    {rideType
                      ? `You were assigned ${rideType.name} based on SheDrives’ inspection and review of your vehicle.`
                      : "Your ride tier will be assigned after SheDrives inspects and reviews your vehicle."}
                  </Text>
                </View>
              ) : null}
            </View>

            <View style={styles.menuBlock}>
              {profileMenu.map((entry) => (
                <Pressable
                  key={entry.id}
                  style={styles.menuRow}
                  onPress={() => navigate(entry)}>
                  <Ionicons name={entry.icon} size={22} color={Colors.black} />
                  <Text style={styles.menuTitle}>{entry.title}</Text>
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={Colors.mutedText}
                    style={styles.menuChevron}
                  />
                </Pressable>
              ))}
            </View>

            <View style={styles.divider} />

            <Pressable style={styles.logoutRow} onPress={handleLogout}>
              <Ionicons
                name="log-out-outline"
                size={22}
                color={Colors.danger}
              />
              <Text style={styles.logoutText}>Log out</Text>
            </Pressable>
          </ScrollView>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  panel: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: SIDEBAR_WIDTH,
    backgroundColor: Colors.white,
    borderTopRightRadius: Radius.xl,
    borderBottomRightRadius: Radius.xl,
  },
  safe: { flex: 1 },
  content: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xl,
    gap: Spacing.md,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingVertical: Spacing.md,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.lightGray,
  },
  avatarFallback: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.pillBackground,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontFamily: Fonts.extraBold,
    fontSize: 17,
    color: Colors.black,
  },
  rewardsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  rewardsText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.black,
  },
  statsRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: 4,
  },
  statCardWide: {
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: 4,
  },
  rideTypeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  rideTypeInfo: {
    gap: 4,
  },
  infoBtn: {
    padding: 2,
  },
  tooltip: {
    marginTop: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  tooltipText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.black,
  },
  statValue: {
    fontFamily: Fonts.extraBold,
    fontSize: 22,
    color: Colors.black,
  },
  statValueDanger: {
    fontFamily: Fonts.extraBold,
    fontSize: 22,
    color: Colors.danger,
  },
  statLabelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  statLabel: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.mutedText,
  },
  menuBlock: {
    marginTop: Spacing.md,
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingVertical: Spacing.md,
  },
  menuTitle: {
    flex: 1,
    // fontFamily: Fonts.semiBold,
    fontSize: 16,
    color: Colors.black,
  },
  menuChevron: {
    marginLeft: "auto",
  },
  divider: {
    height: 1,
    backgroundColor: "#eee",
    marginVertical: Spacing.sm,
  },
  logoutRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingVertical: Spacing.md,
  },
  logoutText: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.danger,
  },
});
