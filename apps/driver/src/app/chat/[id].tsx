import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  getCurrentUserId,
  getRide,
  listMessages,
  sendMessage,
  subscribeToMessages,
  subscribeToPresence,
  supabase,
  uniqueTopic,
  type ChatMessage,
  type Ride,
} from '@shedrives/api';
import { useToast } from '@shedrives/ui/components/shared/toast';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

import { openTurnByTurn, type LatLng } from '@/lib/location';
import { useDriverLocationPublisher } from '@/lib/use-driver-location-publisher';
import { useRiderCancelWatch } from '@/lib/use-rider-cancel-watch';

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // Pull the rider's name + phone off the real ride row so the chat header
  // matches the ride the driver accepted and the call button dials the real
  // rider (falls back to a generic label; phone may be null on older rides).
  const [riderName, setRiderName] = useState('Rider');
  const [riderPhone, setRiderPhone] = useState<string | null>(null);
  const [riderAvatar, setRiderAvatar] = useState<string | null>(null);
  const [pickupNotes, setPickupNotes] = useState<string | null>(null);
  // The pickup point, so the driver can hand off to Google Maps turn-by-turn to
  // reach the rider (the leg where directions matter most — finding her).
  const [pickupCoord, setPickupCoord] = useState<LatLng | null>(null);
  const [pickupLabel, setPickupLabel] = useState('');
  const firstName = riderName.split(' ')[0];
  const toast = useToast();

  // While the driver coordinates here they're heading to the pickup — publish
  // their live position so the rider can watch the car approach.
  useDriverLocationPublisher(id, true);

  // If the rider cancels while the driver is coordinating here, send the driver
  // back to home with a heads-up instead of leaving them in a stale chat.
  useRiderCancelWatch(
    id,
    useCallback(() => {
      router.replace('/(tabs)/home');
      toast.show({ message: 'The rider cancelled this ride.', tone: 'info' });
    }, [toast]),
  );

  useEffect(() => {
    if (!id) return;
    let active = true;
    getRide(id)
      .then((ride) => {
        if (!active || !ride) return;
        if (ride.rider_name) setRiderName(ride.rider_name);
        setRiderPhone(ride.rider_phone);
        setRiderAvatar(ride.rider_avatar_url);
        setPickupNotes(ride.pickup_notes);
        setPickupLabel(ride.pickup ?? '');
        if (ride.pickup_lat != null && ride.pickup_lng != null) {
          setPickupCoord({ latitude: ride.pickup_lat, longitude: ride.pickup_lng });
        }
      })
      .catch(() => {});
    // The rider can edit their pickup note after the driver opens this chat —
    // keep it live.
    const channel = supabase
      .channel(uniqueTopic(`driver-chat-ride-${id}`))
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'rides', filter: `id=eq.${id}` },
        (payload) => {
          if (active) setPickupNotes((payload.new as Ride).pickup_notes);
        },
      )
      .subscribe();
    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [id]);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [myUserId, setMyUserId] = useState<string | null>(null);
  const [otherOnline, setOtherOnline] = useState(false);
  const [draft, setDraft] = useState('');
  const scrollRef = useRef<ScrollView>(null);

  // Append a message, ignoring one we already have (the Realtime echo of our own
  // insert arrives after we've already appended the returned row).
  const addMessage = useCallback((msg: ChatMessage) => {
    setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
  }, []);

  // Load history + subscribe to live messages for this ride.
  useEffect(() => {
    if (!id) return;
    let active = true;
    getCurrentUserId().then((uid) => {
      if (active) setMyUserId(uid);
    });
    listMessages(id)
      .then((rows) => {
        if (active) setMessages(rows);
      })
      .catch(() => {});
    const unsubscribe = subscribeToMessages(id, (msg) => {
      if (active) addMessage(msg);
    });
    const unsubPresence = subscribeToPresence(id, (online) => {
      if (active) setOtherOnline(online);
    });
    return () => {
      active = false;
      unsubscribe();
      unsubPresence();
    };
  }, [id, addMessage]);

  const send = useCallback(async () => {
    const text = draft.trim();
    if (!text || !id) return;
    Haptics.selectionAsync();
    setDraft('');
    try {
      const saved = await sendMessage(id, text);
      addMessage(saved);
    } catch {
      setDraft(text); // restore so the message isn't lost
    }
  }, [draft, id, addMessage]);

  const handleCall = useCallback(() => {
    if (!riderPhone) return;
    Haptics.selectionAsync();
    Linking.openURL(`tel:${riderPhone}`);
  }, [riderPhone]);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <SafeAreaView edges={['top']} style={styles.headerSafe}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Pressable onPress={() => router.back()} hitSlop={8} style={styles.backBtn}>
              <Ionicons name="chevron-back" size={24} color={Colors.black} />
            </Pressable>
            {riderAvatar ? (
              <Image source={{ uri: riderAvatar }} style={styles.avatar} contentFit="cover" />
            ) : (
              <View style={styles.avatar}>
                <Ionicons name="person" size={20} color={Colors.primary} />
              </View>
            )}
            <View>
              <Text style={styles.name}>{riderName}</Text>
              <Text style={[styles.status, !otherOnline && styles.statusOffline]}>
                {otherOnline ? 'Online' : 'Offline'}
              </Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <Pressable
              onPress={handleCall}
              hitSlop={8}
              disabled={!riderPhone}
              style={[styles.callBtn, !riderPhone && styles.callBtnDisabled]}>
              <Ionicons name="call" size={20} color={Colors.primary} />
            </Pressable>
          </View>
        </View>
      </SafeAreaView>

      {pickupCoord ? (
        <View style={styles.pickupBar}>
          <View style={styles.pickupInfo}>
            <Ionicons name="navigate-circle-outline" size={20} color={Colors.primary} />
            <View style={styles.pickupTextWrap}>
              <Text style={styles.pickupLabel}>Pickup</Text>
              {pickupLabel ? (
                <Text style={styles.pickupValue} numberOfLines={1}>{pickupLabel}</Text>
              ) : null}
            </View>
          </View>
          <Pressable
            style={({ pressed }) => [styles.navBtn, pressed && styles.navBtnPressed]}
            onPress={() => openTurnByTurn(pickupCoord)}>
            <Ionicons name="navigate" size={16} color={Colors.white} />
            <Text style={styles.navText}>Navigate</Text>
          </Pressable>
        </View>
      ) : null}

      {pickupNotes ? (
        <View style={styles.notesBanner}>
          <Ionicons name="chatbubble-ellipses-outline" size={16} color={Colors.primary} />
          <Text style={styles.notesBannerText}>
            <Text style={styles.notesBannerLabel}>Pickup note: </Text>
            {pickupNotes}
          </Text>
        </View>
      ) : null}

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.messages}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}>
          {messages.length === 0 ? (
            <View style={styles.emptyChat}>
              <View style={styles.emptyIcon}>
                <Ionicons name="chatbubbles-outline" size={30} color={Colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>No messages yet</Text>
              <Text style={styles.emptyBody}>
                Send {firstName} a message to coordinate your pickup.
              </Text>
            </View>
          ) : (
            messages.map((m) => {
              const isMine = m.senderId === myUserId;
              return (
                <View
                  key={m.id}
                  style={[styles.bubbleRow, isMine ? styles.bubbleRowRight : styles.bubbleRowLeft]}>
                  <View style={[styles.bubble, isMine ? styles.bubbleDriver : styles.bubbleRider]}>
                    <Text
                      style={[styles.bubbleText, isMine ? styles.bubbleTextDriver : styles.bubbleTextRider]}>
                      {m.body}
                    </Text>
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>

        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            value={draft}
            onChangeText={setDraft}
            placeholder={`Message ${firstName}…`}
            placeholderTextColor={Colors.mutedText}
            multiline
            onSubmitEditing={send}
          />
          <Pressable
            style={[styles.sendBtn, !draft.trim() && styles.sendBtnDisabled]}
            onPress={send}
            disabled={!draft.trim()}>
            <Ionicons name="send" size={18} color={Colors.white} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  flex: {
    flex: 1,
  },
  headerSafe: {
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.inputBorder,
    zIndex: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  backBtn: {
    padding: 2,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  status: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.success,
  },
  statusOffline: {
    color: Colors.mutedText,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  startLink: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.primary,
  },
  callBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  callBtnDisabled: {
    opacity: 0.4,
  },
  pickupBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.sm,
    paddingLeft: Spacing.md,
    paddingRight: Spacing.sm,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.md,
  },
  pickupInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  pickupTextWrap: {
    flex: 1,
  },
  pickupLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: Colors.primary,
  },
  pickupValue: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.black,
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
  },
  navBtnPressed: {
    opacity: 0.9,
  },
  navText: {
    fontFamily: Fonts.bold,
    fontSize: 13,
    color: Colors.white,
  },
  notesBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.md,
  },
  notesBannerText: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.black,
  },
  notesBannerLabel: {
    fontFamily: Fonts.bold,
    color: Colors.primary,
  },
  messages: {
    flexGrow: 1,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  emptyChat: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xxxl,
    gap: Spacing.sm,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  emptyTitle: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.black,
  },
  emptyBody: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.mutedText,
    textAlign: 'center',
  },
  bubbleRow: {
    flexDirection: 'row',
  },
  bubbleRowLeft: {
    justifyContent: 'flex-start',
  },
  bubbleRowRight: {
    justifyContent: 'flex-end',
  },
  bubble: {
    maxWidth: '78%',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.lg,
  },
  bubbleDriver: {
    backgroundColor: Colors.primary,
    borderBottomRightRadius: Radius.sm,
  },
  bubbleRider: {
    backgroundColor: Colors.lightGray,
    borderBottomLeftRadius: Radius.sm,
  },
  bubbleText: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  bubbleTextDriver: {
    color: Colors.white,
  },
  bubbleTextRider: {
    color: Colors.black,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.inputBorder,
  },
  input: {
    flex: 1,
    maxHeight: 120,
    minHeight: 44,
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.black,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.4,
  },
});
