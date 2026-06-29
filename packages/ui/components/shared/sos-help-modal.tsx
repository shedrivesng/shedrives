import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Linking,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '../../constants/theme';
import { getSosSender } from '../../lib/sos-sender';
import { getTrustedContacts } from '../../lib/trusted-contacts';

// A Google Maps pin for the user's current position, dropped into the alert so
// contacts can see WHERE she is, not just that she needs help. (A truly *live*,
// continuously-updating link needs a hosted tracking page — a planned follow-up
// on shedrivesng.com; this static pin is the on-device first step.)
function mapsLink(lat: number, lng: number): string {
  return `https://www.google.com/maps?q=${lat},${lng}`;
}

function buildSosMessage(locationLink: string | null): string {
  const base = 'SOS from SheDrives — I need help. Please check on me.';
  return locationLink ? `${base} My current location: ${locationLink}` : base;
}

// Best-effort, time-boxed GPS fix → a maps link, or null if we can't get one in
// time (permission denied / no signal). Started the moment the SOS modal opens
// so a fix is usually ready by the time the countdown ends. Mirrors the apps'
// own location helper but stays self-contained to keep @shedrives/ui app-agnostic.
async function captureLocationLink(): Promise<string | null> {
  try {
    let granted = (await Location.getForegroundPermissionsAsync()).status === 'granted';
    if (!granted) {
      granted = (await Location.requestForegroundPermissionsAsync()).status === 'granted';
    }
    if (!granted) return null;
    const fresh = Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), 4000));
    const pos =
      (await Promise.race([fresh, timeout])) ??
      (await Location.getLastKnownPositionAsync().catch(() => null));
    if (!pos) return null;
    return mapsLink(pos.coords.latitude, pos.coords.longitude);
  } catch {
    return null;
  }
}

// Opens the phone's Messages app with the alert pre-filled and *every* trusted
// contact already in the recipient list, so one action texts them all rather
// than one tap per contact. SMS (over WhatsApp) keeps every contact reachable
// regardless of which apps they have. A truly silent/zero-tap blast needs a
// backend SMS gateway (Twilio / the Termii edge function); this is the on-device
// equivalent until that's wired.
function openSmsToAll(contacts: { phone: string }[], locationLink: string | null) {
  const numbers = contacts
    .map((c) => c.phone.replace(/[^\d+]/g, ''))
    .filter(Boolean)
    .join(',');
  if (!numbers) return;
  const body = encodeURIComponent(buildSosMessage(locationLink));
  // iOS expects `&body=`, Android expects `?body=`.
  const separator = Platform.OS === 'ios' ? '&' : '?';
  Linking.openURL(`sms:${numbers}${separator}body=${body}`).catch(() => undefined);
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
  // Kicked off the instant the modal opens so a GPS fix is usually ready by the
  // time the countdown ends; RequestedActions awaits it before texting.
  const locationLinkRef = useRef<Promise<string | null> | null>(null);

  // Reset to a fresh, auto-counting state every time the modal opens.
  useEffect(() => {
    if (visible) {
      setStatus('counting');
      setSeconds(COUNTDOWN_SECONDS);
      dragX.setValue(0);
      locationLinkRef.current = captureLocationLink();
    }
  }, [visible, dragX]);

  // Drive the countdown one tick at a time while we're counting, pulsing a haptic
  // each second so the alarm is felt as well as seen.
  useEffect(() => {
    if (!visible || status !== 'counting') return;
    if (seconds <= 0) {
      setStatus('requested');
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    const id = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [visible, status, seconds]);

  // Notify the parent the instant we reach the requested state, with a strong
  // warning buzz marking that help has actually been requested.
  useEffect(() => {
    if (status === 'requested') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      onRequest?.();
    }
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
              <RequestedActions locationLink={locationLinkRef.current} />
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

// Shown once the countdown completes: fires a single SMS to *all* trusted
// contacts at once (we deliberately don't auto-notify SheDrives, to discourage
// abuse). The alert is sent the moment we land here, then we show a confirmed
// "Request sent" state with the option to resend.
function RequestedActions({ locationLink }: { locationLink: Promise<string | null> | null }) {
  const contacts = getTrustedContacts();
  const fired = useRef(false);
  // 'sending' = backend fan-out in flight; 'sent' = at least one text went out;
  // 'fallback' = backend unavailable, so we opened the on-device composer.
  const [state, setState] = useState<'sending' | 'sent' | 'fallback'>('sending');
  // Resolved maps link (captured while the countdown ran); reused on "Send again".
  const linkRef = useRef<string | null>(null);

  const names = contacts.map((c) => c.name.split(' ')[0]).join(', ');

  // Zero-tap backend fan-out (Termii, paid by SheDrives — works with no airtime).
  const sendViaBackend = async (): Promise<boolean> => {
    const sender = getSosSender();
    if (!sender) return false;
    try {
      const res = await sender(linkRef.current);
      return res.sent > 0;
    } catch {
      return false;
    }
  };

  // Last resort: open the phone's Messages app pre-filled to all contacts.
  const openComposer = () => openSmsToAll(contacts, linkRef.current);

  const run = async () => {
    setState('sending');
    if (await sendViaBackend()) {
      setState('sent');
    } else {
      openComposer();
      setState('fallback');
    }
  };

  // Alert everyone once, automatically, as soon as the countdown finishes —
  // waiting first for the GPS fix started when the modal opened so the alert
  // carries a location pin (falls back to no pin if it didn't land in time).
  useEffect(() => {
    if (fired.current || contacts.length === 0) return;
    fired.current = true;
    let cancelled = false;
    void (async () => {
      linkRef.current = locationLink ? await locationLink : null;
      if (!cancelled) await run();
    })();
    return () => {
      cancelled = true;
    };
    // Mount-once: contacts are read at the moment the alert fires.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  if (state === 'sending') {
    return (
      <View style={styles.sendingWrap}>
        <ActivityIndicator color={Colors.primary} />
        <Text style={styles.notifySub}>Alerting {names}…</Text>
      </View>
    );
  }

  if (state === 'sent') {
    return (
      <View style={styles.sentWrap}>
        <View style={styles.sentRow}>
          <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
          <Text style={styles.sentLabel}>Alert sent</Text>
        </View>
        <Text style={styles.sentSub}>{names} were texted your location.</Text>
        <Pressable onPress={run} hitSlop={8}>
          <Text style={styles.resendLink}>Send again</Text>
        </Pressable>
      </View>
    );
  }

  // fallback: backend unavailable — the composer was opened; offer a manual retry.
  return (
    <View style={styles.notifyWrap}>
      <Pressable style={styles.smsBtn} onPress={openComposer}>
        <Ionicons name="chatbubble-ellipses" size={18} color={Colors.white} />
        <Text style={styles.smsLabel}>Send alert to contacts</Text>
      </Pressable>
      <Text style={styles.notifySub}>We’ll text {names} your location.</Text>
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
  notifySub: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
    textAlign: 'center',
  },
  sendingWrap: {
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  sentWrap: {
    alignItems: 'center',
    gap: Spacing.xs,
  },
  sentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  sentLabel: {
    fontFamily: Fonts.bold,
    fontSize: 17,
    color: Colors.success,
  },
  sentSub: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.mutedText,
    textAlign: 'center',
  },
  resendLink: {
    marginTop: Spacing.xs,
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.primary,
  },
  smsBtn: {
    height: BUTTON_HEIGHT,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  smsLabel: {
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
