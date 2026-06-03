import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '../../constants/theme';

const COUNTDOWN_SECONDS = 5;

// idle      → button reads "Request for help", tap to (re)start the countdown
// counting  → button shows the countdown + an X to cancel; auto-completes at 0
// requested → countdown finished, help has been requested (terminal state)
type Status = 'idle' | 'counting' | 'requested';

type Props = {
  visible: boolean;
  onClose: () => void;
  // Fired once when the countdown completes (the moment help is actually sent).
  onRequest?: () => void;
};

export function SosHelpModal({ visible, onClose, onRequest }: Props) {
  const [status, setStatus] = useState<Status>('counting');
  const [seconds, setSeconds] = useState(COUNTDOWN_SECONDS);

  // Reset to a fresh, auto-counting state every time the modal opens.
  useEffect(() => {
    if (visible) {
      setStatus('counting');
      setSeconds(COUNTDOWN_SECONDS);
    }
  }, [visible]);

  // Drive the countdown one tick at a time while we're counting.
  useEffect(() => {
    if (!visible || status !== 'counting') return;
    if (seconds <= 0) {
      setStatus('requested');
      return;
    }
    const id = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [visible, status, seconds]);

  // Notify the parent the instant we reach the requested state.
  useEffect(() => {
    if (status === 'requested') onRequest?.();
  }, [status, onRequest]);

  const startCountdown = () => {
    setSeconds(COUNTDOWN_SECONDS);
    setStatus('counting');
  };

  const cancelCountdown = () => setStatus('idle');

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.card} onPress={() => {}}>
          <View style={styles.badge}>
            <Text style={styles.asterisk}>✱</Text>
          </View>

          <Text style={styles.title}>Need help?</Text>
          <Text style={styles.body}>
            {status === 'requested'
              ? 'Help is on the way. Your live location and trip details have been shared with our safety team.'
              : 'We’ll alert our safety team and share your live location. Cancel before the timer ends if you’re okay.'}
          </Text>

          <View style={styles.actions}>
            {status === 'counting' ? (
              <View style={styles.countingButton}>
                <Text style={styles.countingLabel}>Requesting help · {seconds}s</Text>
                <Pressable
                  onPress={cancelCountdown}
                  hitSlop={10}
                  style={styles.cancelCircle}>
                  <Ionicons name="close" size={18} color={Colors.white} />
                </Pressable>
              </View>
            ) : status === 'requested' ? (
              <View style={styles.requestedButton}>
                <Ionicons name="checkmark-circle" size={20} color={Colors.white} />
                <Text style={styles.requestedLabel}>Help requested</Text>
              </View>
            ) : (
              <Pressable onPress={startCountdown} style={styles.requestButton}>
                <Text style={styles.requestLabel}>Request for help</Text>
              </Pressable>
            )}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const BUTTON_HEIGHT = 56;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    gap: Spacing.md,
    alignItems: 'center',
  },
  badge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  asterisk: {
    fontFamily: Fonts.extraBold,
    fontSize: 30,
    color: Colors.primary,
    lineHeight: 34,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 22,
    color: Colors.black,
    textAlign: 'center',
  },
  body: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.mutedText,
    textAlign: 'center',
  },
  actions: {
    marginTop: Spacing.sm,
    width: '100%',
  },
  // counting
  countingButton: {
    height: BUTTON_HEIGHT,
    borderRadius: Radius.pill,
    backgroundColor: Colors.danger,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  countingLabel: {
    flex: 1,
    textAlign: 'center',
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.white,
  },
  cancelCircle: {
    position: 'absolute',
    right: Spacing.sm,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  // requested
  requestedButton: {
    height: BUTTON_HEIGHT,
    borderRadius: Radius.pill,
    backgroundColor: Colors.success,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  requestedLabel: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.white,
  },
  // idle
  requestButton: {
    height: BUTTON_HEIGHT,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  requestLabel: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.white,
  },
});
