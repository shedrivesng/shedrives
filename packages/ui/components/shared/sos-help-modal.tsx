import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Linking,
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '../../constants/theme';
import { getTrustedContacts } from '../../lib/trusted-contacts';

const WHATSAPP_GREEN = '#25D366';

const SOS_MESSAGE =
  'SOS from SheDrives — I need help. Please check on me. My live trip: https://shedrives.ng/track/me';

// Opens WhatsApp with the alert pre-filled for one contact. WhatsApp has no
// on-device API to send silently or to several people at once, so this is one
// tap per contact — fully automatic fan-out needs the WhatsApp Business API on
// a backend.
function openWhatsApp(phone: string) {
  const number = phone.replace(/\D/g, '');
  const text = encodeURIComponent(SOS_MESSAGE);
  Linking.openURL(`whatsapp://send?phone=${number}&text=${text}`).catch(() => {
    Linking.openURL(`https://wa.me/${number}?text=${text}`).catch(() => undefined);
  });
}

const COUNTDOWN_SECONDS = 5;

const KNOB_SIZE = 40;
const KNOB_INSET = 6;
// Fraction of the track the knob must cross (leftward) to cancel.
const CANCEL_FRACTION = 0.55;

// idle      → button reads "Request for help", tap to (re)start the countdown
// counting  → countdown + a knob you slide left (or tap) to cancel; auto-completes at 0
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

  // Horizontal offset of the drag knob (0 = parked on the right, negative = dragged left).
  // cancelRef keeps the pan responder (created once) pointed at the latest cancel handler;
  // maxTravelRef holds how far left the knob can slide, measured from the track's width.
  const dragX = useRef(new Animated.Value(0)).current;
  const cancelRef = useRef<() => void>(() => {});
  const maxTravelRef = useRef(0);

  // Reset to a fresh, auto-counting state every time the modal opens.
  useEffect(() => {
    if (visible) {
      setStatus('counting');
      setSeconds(COUNTDOWN_SECONDS);
      dragX.setValue(0);
    }
  }, [visible, dragX]);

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
    dragX.setValue(0);
    setSeconds(COUNTDOWN_SECONDS);
    setStatus('counting');
  };

  const cancelCountdown = () => {
    dragX.setValue(0);
    setStatus('idle');
  };
  cancelRef.current = cancelCountdown;

  // The knob cancels on a tap or once dragged left past CANCEL_FRACTION of the track;
  // a shorter drag springs it back to the right.
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 4,
      onPanResponderMove: (_, g) => {
        dragX.setValue(Math.max(-maxTravelRef.current, Math.min(0, g.dx)));
      },
      onPanResponderRelease: (_, g) => {
        const isTap = Math.abs(g.dx) < 6 && Math.abs(g.dy) < 6;
        if (isTap || g.dx <= -maxTravelRef.current * CANCEL_FRACTION) {
          cancelRef.current();
        } else {
          Animated.spring(dragX, { toValue: 0, useNativeDriver: true, friction: 7 }).start();
        }
      },
    })
  ).current;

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
              ? 'Alert your trusted contacts with your live location and trip details.'
              : 'We’ll share your live location with your trusted contacts. Cancel before the timer ends if you’re okay.'}
          </Text>

          <View style={styles.actions}>
            {status === 'counting' ? (
              <View
                style={styles.countingButton}
                onLayout={(e) => {
                  maxTravelRef.current = Math.max(
                    0,
                    e.nativeEvent.layout.width - KNOB_SIZE - KNOB_INSET * 2
                  );
                }}>
                <Text style={styles.countingLabel}>Slide to cancel · {seconds}s</Text>
                <Animated.View
                  {...pan.panHandlers}
                  style={[styles.knob, { transform: [{ translateX: dragX }] }]}>
                  <Ionicons name="chevron-back-outline" size={20} color={Colors.danger} />
                </Animated.View>
              </View>
            ) : status === 'requested' ? (
              <RequestedActions />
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

// Shown once the countdown completes: channels to alert the saved trusted
// contacts (we deliberately don't auto-notify SheDrives, to discourage abuse).
function RequestedActions() {
  const contacts = getTrustedContacts();

  if (contacts.length === 0) {
    return (
      <View style={styles.noContactsBox}>
        <Ionicons name="people-outline" size={18} color={Colors.mutedText} />
        <Text style={styles.noContactsText}>
          Add trusted contacts in your profile to alert them in an emergency.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.notifyWrap}>
      {contacts.map((contact) => (
        <Pressable
          key={contact.id}
          style={styles.waBtn}
          onPress={() => openWhatsApp(contact.phone)}>
          <Ionicons name="logo-whatsapp" size={18} color={Colors.white} />
          <Text style={styles.waLabel}>Alert {contact.name.split(' ')[0]} on WhatsApp</Text>
        </Pressable>
      ))}
    </View>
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
  // counting (track + draggable knob)
  countingButton: {
    height: BUTTON_HEIGHT,
    borderRadius: Radius.pill,
    backgroundColor: Colors.danger,
    justifyContent: 'center',
    alignItems: 'center',
    // Reserve room on the right so the centred label clears the parked knob.
    paddingLeft: KNOB_SIZE + KNOB_INSET,
    paddingRight: KNOB_SIZE + KNOB_INSET,
    overflow: 'hidden',
  },
  countingLabel: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.white,
  },
  knob: {
    position: 'absolute',
    right: KNOB_INSET,
    width: KNOB_SIZE,
    height: KNOB_SIZE,
    borderRadius: KNOB_SIZE / 2,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  // requested — notify trusted contacts
  notifyWrap: {
    gap: Spacing.sm,
  },
  waBtn: {
    height: BUTTON_HEIGHT,
    borderRadius: Radius.pill,
    backgroundColor: WHATSAPP_GREEN,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  waLabel: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.white,
  },
  noContactsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.lightGray,
  },
  noContactsText: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.mutedText,
    lineHeight: 18,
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
