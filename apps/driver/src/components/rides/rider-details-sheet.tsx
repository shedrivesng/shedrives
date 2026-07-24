import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

// The Uber-style "Something wrong?" reasons, reused for cancelling from the
// go-to-pickup and trip screens.
const CANCEL_REASONS = [
  'Accepted trip by accident',
  'Problem with pickup route',
  'Made a wrong turn',
  'Pickup isn’t worth it',
  'Not safe to pick up',
  'Vehicle issue',
];

type Props = {
  visible: boolean;
  riderName: string;
  avatarUrl?: string | null;
  // Ride tier label (e.g. "Standard") and how the rider is paying.
  tier?: string | null;
  payment: string;
  phone?: string | null;
  onCall: () => void;
  // A reason was chosen → cancel the ride with it.
  onCancelWithReason: (reason: string) => void;
  onClose: () => void;
};

/**
 * Opened by the person icon on the go-to-pickup / trip screens. Shows who the
 * rider is (name, tier, payment, a call shortcut) and — as on Uber — a list of
 * reasons that cancel the ride when tapped.
 */
export function RiderDetailsSheet({
  visible,
  riderName,
  avatarUrl,
  tier,
  payment,
  phone,
  onCall,
  onCancelWithReason,
  onClose,
}: Props) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom + 16, 28) }]}>
          <View style={styles.handle} />

          {/* Rider header */}
          <View style={styles.header}>
            <Pressable onPress={onClose} hitSlop={8} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={Colors.mutedText} />
            </Pressable>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatar} contentFit="cover" />
            ) : (
              <View style={styles.avatar}>
                <Ionicons name="person" size={26} color={Colors.primary} />
              </View>
            )}
            <View style={styles.headerText}>
              <Text style={styles.name}>{riderName}</Text>
              <Text style={styles.meta}>
                {[tier, payment].filter(Boolean).join(' · ')}
              </Text>
            </View>
            <Pressable
              onPress={onCall}
              hitSlop={8}
              disabled={!phone}
              style={[styles.callBtn, !phone && styles.callBtnDisabled]}>
              <Ionicons name="call" size={20} color={Colors.primary} />
            </Pressable>
          </View>

          <View style={styles.divider} />

          <Text style={styles.sectionLabel}>Something wrong? Choose an issue:</Text>

          <ScrollView style={styles.reasons} showsVerticalScrollIndicator={false}>
            {CANCEL_REASONS.map((reason) => (
              <Pressable
                key={reason}
                style={({ pressed }) => [styles.reasonRow, pressed && styles.reasonRowPressed]}
                onPress={() => onCancelWithReason(reason)}>
                <Ionicons name="close" size={20} color={Colors.danger} />
                <Text style={styles.reasonText}>{reason}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  sheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: '#E2E8F0',
    borderRadius: Radius.pill,
    alignSelf: 'center',
    marginBottom: Spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  closeBtn: {
    position: 'absolute',
    top: -Spacing.xs,
    right: 0,
    zIndex: 1,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontFamily: Fonts.extraBold,
    fontSize: 20,
    color: Colors.black,
  },
  meta: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.mutedText,
  },
  callBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  callBtnDisabled: {
    opacity: 0.4,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.inputBorder,
    marginVertical: Spacing.lg,
  },
  sectionLabel: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.mutedText,
    marginBottom: Spacing.sm,
  },
  reasons: {
    flexGrow: 0,
  },
  reasonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.inputBorder,
  },
  reasonRowPressed: {
    opacity: 0.6,
  },
  reasonText: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.black,
  },
});
