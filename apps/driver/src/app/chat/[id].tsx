import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

import { StartRideModal } from '@/components/rides/start-ride-modal';
import { rideRequests } from '@/data/requests';

type ChatMessage = {
  id: string;
  text: string;
  sender: 'driver' | 'rider';
};

let messageSeq = 0;
const nextId = () => `m${messageSeq++}`;

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const request = rideRequests.find((r) => r.id === id);
  const riderName = request?.name ?? 'Rider';
  const firstName = riderName.split(' ')[0];

  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: nextId(), sender: 'rider', text: `Hi, I'm waiting at ${request?.pickup ?? 'the pickup point'}.` },
  ]);
  const [draft, setDraft] = useState('');
  const [startModalVisible, setStartModalVisible] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const send = useCallback(() => {
    const text = draft.trim();
    if (!text) return;
    Haptics.selectionAsync();
    setMessages((prev) => [...prev, { id: nextId(), sender: 'driver', text }]);
    setDraft('');
  }, [draft]);

  const handleCall = useCallback(() => {
    Haptics.selectionAsync();
    // TODO: launch the dialer (expo-linking tel:) once rider numbers exist.
  }, []);

  const startRide = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setStartModalVisible(false);
    if (id) router.push({ pathname: '/active-ride', params: { id } });
  }, [id]);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <SafeAreaView edges={['top']} style={styles.headerSafe}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Pressable onPress={() => router.back()} hitSlop={8} style={styles.backBtn}>
              <Ionicons name="chevron-back" size={24} color={Colors.black} />
            </Pressable>
            <View style={styles.avatar}>
              <Ionicons name="person" size={20} color={Colors.primary} />
            </View>
            <View>
              <Text style={styles.name}>{riderName}</Text>
              <Text style={styles.status}>Online</Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <Pressable onPress={() => setStartModalVisible(true)} hitSlop={8}>
              <Text style={styles.startLink}>Start ride</Text>
            </Pressable>
            <Pressable onPress={handleCall} hitSlop={8} style={styles.callBtn}>
              <Ionicons name="call" size={20} color={Colors.primary} />
            </Pressable>
          </View>
        </View>
      </SafeAreaView>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.messages}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}>
          {messages.map((m) => {
            const isDriver = m.sender === 'driver';
            return (
              <View
                key={m.id}
                style={[styles.bubbleRow, isDriver ? styles.bubbleRowRight : styles.bubbleRowLeft]}>
                <View style={[styles.bubble, isDriver ? styles.bubbleDriver : styles.bubbleRider]}>
                  <Text style={[styles.bubbleText, isDriver ? styles.bubbleTextDriver : styles.bubbleTextRider]}>
                    {m.text}
                  </Text>
                </View>
              </View>
            );
          })}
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

      <StartRideModal
        visible={startModalVisible}
        riderName={firstName}
        onClose={() => setStartModalVisible(false)}
        onStart={startRide}
      />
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
  messages: {
    padding: Spacing.lg,
    gap: Spacing.sm,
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
