import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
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
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { riderChatRedirect } from '@/lib/ride-routing';

export default function ChatScreen() {
  // `id` is the RIDE id (passed from ride-tracking). We look the ride up for the
  // driver's name; messages are keyed off the same ride id on both apps.
  const { id } = useLocalSearchParams<{ id: string }>();
  const [driverName, setDriverName] = useState('Driver');
  const [driverPhone, setDriverPhone] = useState<string | null>(null);
  const [driverAvatar, setDriverAvatar] = useState<string | null>(null);
  const firstName = driverName.split(' ')[0];

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [myUserId, setMyUserId] = useState<string | null>(null);
  const [otherOnline, setOtherOnline] = useState(false);
  const [draft, setDraft] = useState('');
  const scrollRef = useRef<ScrollView>(null);
  // Only redirect while this screen is on top — a chat left mounted in the stack
  // must not yank the rider to home when its realtime sub sees a terminal status.
  const focusedRef = useRef(true);
  useFocusEffect(
    useCallback(() => {
      focusedRef.current = true;
      return () => {
        focusedRef.current = false;
      };
    }, []),
  );

  // Append a message, ignoring one we already have (the Realtime echo of our own
  // insert arrives after we've already appended the returned row).
  const addMessage = useCallback((msg: ChatMessage) => {
    setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
  }, []);

  // Load the ride (for the header name), message history, and live updates.
  useEffect(() => {
    if (!id) return;
    let active = true;
    getCurrentUserId().then((uid) => {
      if (active) setMyUserId(uid);
    });
    // Chat is a screen the rider opens over the ride sheet. While the driver is
    // still coordinating (accepted/arrived) we leave them here; once the trip
    // starts they go to the map/sheet, and on completion/cancel they're routed
    // out — even if they reopened the app straight onto this screen.
    const applyStatus = (r: Ride) => {
      if (!active) return;
      const redirect = riderChatRedirect(r);
      if (redirect && focusedRef.current) router.replace(redirect);
    };
    getRide(id)
      .then((ride) => {
        if (!active || !ride) return;
        if (ride.driver_name) setDriverName(ride.driver_name);
        setDriverPhone(ride.driver_phone);
        setDriverAvatar(ride.driver_avatar_url);
        applyStatus(ride);
      })
      .catch(() => {});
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
    const rideChannel = supabase
      .channel(uniqueTopic(`chat-ride-${id}`))
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'rides', filter: `id=eq.${id}` },
        (payload) => applyStatus(payload.new as Ride),
      )
      .subscribe();
    return () => {
      active = false;
      unsubscribe();
      unsubPresence();
      supabase.removeChannel(rideChannel);
    };
  }, [id, addMessage]);

  const send = useCallback(async () => {
    const text = draft.trim();
    if (!text || !id) return;
    setDraft('');
    try {
      const saved = await sendMessage(id, text);
      addMessage(saved);
    } catch {
      setDraft(text); // restore so the message isn't lost
    }
  }, [draft, id, addMessage]);

  const handleCall = useCallback(() => {
    if (!driverPhone) return;
    Linking.openURL(`tel:${driverPhone}`);
  }, [driverPhone]);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <SafeAreaView edges={['top']} style={styles.headerSafe}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Pressable onPress={() => router.back()} hitSlop={8} style={styles.backBtn}>
              <Ionicons name="chevron-back" size={24} color={Colors.black} />
            </Pressable>
            {driverAvatar ? (
              <Image source={{ uri: driverAvatar }} style={styles.avatar} contentFit="cover" />
            ) : (
              <View style={styles.avatar}>
                <Ionicons name="person" size={20} color={Colors.primary} />
              </View>
            )}
            <View>
              <Text style={styles.name}>{driverName}</Text>
              <Text style={[styles.status, !otherOnline && styles.statusOffline]}>
                {otherOnline ? 'Online' : 'Offline'}
              </Text>
            </View>
          </View>
          <Pressable
            onPress={handleCall}
            hitSlop={8}
            disabled={!driverPhone}
            style={[styles.callBtn, !driverPhone && styles.callBtnDisabled]}>
            <Ionicons name="call" size={20} color={Colors.primary} />
          </Pressable>
        </View>
      </SafeAreaView>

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
                Send {firstName} a message about your pickup or any details.
              </Text>
            </View>
          ) : (
            messages.map((m) => {
              const isMine = m.senderId === myUserId;
              return (
                <View
                  key={m.id}
                  style={[styles.bubbleRow, isMine ? styles.bubbleRowRight : styles.bubbleRowLeft]}>
                  <View style={[styles.bubble, isMine ? styles.bubbleRider : styles.bubbleDriver]}>
                    <Text
                      style={[styles.bubbleText, isMine ? styles.bubbleTextRider : styles.bubbleTextDriver]}>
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
  bubbleRider: {
    backgroundColor: Colors.primary,
    borderBottomRightRadius: Radius.sm,
  },
  bubbleDriver: {
    backgroundColor: Colors.lightGray,
    borderBottomLeftRadius: Radius.sm,
  },
  bubbleText: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  bubbleTextRider: {
    color: Colors.white,
  },
  bubbleTextDriver: {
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
