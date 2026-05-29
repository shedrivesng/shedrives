import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@shedrives/ui/components/auth/app-header';
import { TextField } from '@shedrives/ui/components/auth/text-field';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

const SUPPORT_PHONE = '+2348000000000';
const SUPPORT_EMAIL = 'support@shedrives.ng';
const SUPPORT_WHATSAPP = '2348000000000';

type Channel = {
  id: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  value: string;
  url: string;
};

const CHANNELS: Channel[] = [
  {
    id: 'call',
    icon: 'call-outline',
    label: 'Call us',
    value: '+234 800 000 0000',
    url: `tel:${SUPPORT_PHONE}`,
  },
  {
    id: 'email',
    icon: 'mail-outline',
    label: 'Email',
    value: SUPPORT_EMAIL,
    url: `mailto:${SUPPORT_EMAIL}`,
  },
  {
    id: 'whatsapp',
    icon: 'logo-whatsapp',
    label: 'WhatsApp',
    value: 'Chat with our support team',
    url: `whatsapp://send?phone=${SUPPORT_WHATSAPP}`,
  },
];

export default function ContactSupportScreen() {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const canSend = subject.trim().length >= 3 && message.trim().length >= 10;

  const handleChannelPress = async (channel: Channel) => {
    Haptics.selectionAsync();
    try {
      await Linking.openURL(channel.url);
    } catch {
      // TODO: fallback toast
    }
  };

  const handleSend = () => {
    if (!canSend) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    // TODO: persist support message
    setSubject('');
    setMessage('');
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <AppHeader showBack onBack={() => router.back()} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.headingBlock}>
            <Text style={styles.title}>Contact Support</Text>
            <Text style={styles.subtitle}>
              We&apos;re here to help. Reach out through your preferred channel
              and we&apos;ll get back to you.
            </Text>
          </View>

          <View style={styles.section}>
            {/* <Text style={styles.sectionTitle}>Quick contact</Text> */}
            <View style={styles.channels}>
              {CHANNELS.map((channel) => (
                <Pressable
                  key={channel.id}
                  style={styles.channel}
                  onPress={() => handleChannelPress(channel)}>
                  <View style={styles.channelIcon}>
                    <Ionicons name={channel.icon} size={20} color={Colors.primary} />
                  </View>
                  <View style={styles.channelText}>
                    <Text style={styles.channelLabel}>{channel.label}</Text>
                    <Text style={styles.channelValue}>{channel.value}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={Colors.mutedText} />
                </Pressable>
              ))}
            </View>
          </View>

          {/* <View style={styles.section}>
            <Text style={styles.sectionTitle}>Send us a message</Text>
            <TextField
              label="Subject"
              value={subject}
              onChangeText={setSubject}
              placeholder="What can we help with?"
            />
            <TextField
              label="Message"
              value={message}
              onChangeText={setMessage}
              placeholder="Tell us more so we can help..."
              multiline
              style={styles.messageInput}
            />
          </View> */}
        </ScrollView>

        <View style={styles.footer}>
          <PrimaryButton label="Send message" onPress={handleSend} disabled={!canSend} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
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
  scroll: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xl,
    gap: Spacing.xl,
  },
  headingBlock: {
    gap: Spacing.sm,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 28,
    color: Colors.black,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: Colors.mutedText,
  },
  section: {
    gap: Spacing.md,
  },
  sectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.black,
  },
  channels: {
    gap: Spacing.sm,
  },
  channel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.lg,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: '#f0e6eb',
    borderRadius: Radius.md,
  },
  channelIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  channelText: {
    flex: 1,
    gap: 2,
  },
  channelLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.black,
  },
  channelValue: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
  },
  messageInput: {
    minHeight: 120,
    textAlignVertical: 'top',
  },
  footer: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
  },
});
