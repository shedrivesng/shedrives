import { Ionicons } from "@expo/vector-icons";
import { Colors, Fonts, Radius, Spacing } from "@shedrives/ui/constants/theme";
import * as Haptics from "expo-haptics";
import { useCallback } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

type Props = {
  visible: boolean;
  onClose: () => void;
  onAllow: () => void;
};

export function LocationPermissionSheet({ visible, onClose, onAllow }: Props) {
  const handleAllow = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onAllow();
  }, [onAllow]);

  const handleMaybeLater = useCallback(() => {
    Haptics.selectionAsync();
    onClose();
  }, [onClose]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={styles.sheetContainer}
          onPress={() => {}}
          onStartShouldSetResponder={() => true}>
          <View style={styles.sheet}>
            {/* Handle bar */}
            <View style={styles.handle} />

            <ScrollView
              contentContainerStyle={styles.content}
              showsVerticalScrollIndicator={false}
              scrollEnabled={false}>
              {/* Illustration Container */}
              <View style={styles.illustration}>
                {/* Map background circle */}
                <View style={styles.mapBackground} />

                {/* Car with pin */}
                <View style={styles.carContainer}>
                  {/* Car body */}
                  <View style={styles.car}>
                    <Ionicons
                      name="car-outline"
                      size={48}
                      color={Colors.primary}
                    />
                  </View>

                  {/* Location pin */}
                  <View style={styles.pinContainer}>
                    <Ionicons
                      name="location-sharp"
                      size={28}
                      color={Colors.white}
                    />
                  </View>
                </View>
              </View>

              {/* Text Content */}
              <View style={styles.textContent}>
                <Text style={styles.title}>Allow location access</Text>
                <Text style={styles.subtitle}>
                  We need your location to find nearby ride requests.
                </Text>
              </View>

              {/* Buttons */}
              <View style={styles.buttons}>
                <Pressable style={styles.primaryButton} onPress={handleAllow}>
                  <Ionicons
                    name="location-outline"
                    size={22}
                    color={Colors.white}
                    style={styles.buttonIcon}
                  />
                  <Text style={styles.primaryButtonText}>
                    Allow location access
                  </Text>
                </Pressable>

                <Pressable
                  style={styles.secondaryButton}
                  onPress={handleMaybeLater}>
                  <Text style={styles.secondaryButtonText}>Maybe later</Text>
                </Pressable>
              </View>

              {/* Helper Text */}
              <View style={styles.footer}>
                <Ionicons
                  name="shield-half-outline"
                  size={24}
                  color={Colors.primary}
                />
                <Text style={styles.helperText}>
                  Your location is only used to match you with nearby requests and keep you safe
                </Text>
              </View>
            </ScrollView>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  sheetContainer: {
    width: "100%",
  },
  sheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingTop: Spacing.md,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xl,
  },
  handle: {
    width: 48,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.pillBackground,
    alignSelf: "center",
    marginBottom: Spacing.lg,
  },
  content: {
    gap: Spacing.lg,
  },
  illustration: {
    width: 160,
    height: 160,
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "center",
    marginBottom: Spacing.lg,
  },
  mapBackground: {
    position: "absolute",
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: Colors.pillBackground,
  },
  carContainer: {
    position: "relative",
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  car: {
    justifyContent: "center",
    alignItems: "center",
  },
  pinContainer: {
    position: "absolute",
    top: 24,
    right: 28,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  textContent: {
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.primary,
    textAlign: "center",
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.mutedText,
    textAlign: "center",
    lineHeight: 19,
  },
  buttons: {
    width: "100%",
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  primaryButton: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.lg + 2,
    paddingHorizontal: Spacing.xl,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    // gap: Spacing.xs,
  },
  buttonIcon: {
    marginRight: Spacing.xs,
  },
  primaryButtonText: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.white,
  },
  secondaryButton: {
    paddingVertical: Spacing.lg + 2,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButtonText: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.mutedText,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  helperText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
    flex: 1,
    lineHeight: 16,
    textAlign: 'center',
  },
});
