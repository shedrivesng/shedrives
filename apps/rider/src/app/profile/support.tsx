import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  Animated,
  LayoutAnimation,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  UIManager,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TabsHeader } from '@/components/shared/tabs-header';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { FAQ_ITEMS, type FaqItem } from '@/data/profile';
import { useAnimatedPress } from '@shedrives/ui/hooks/use-animated-press';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// SheDrives support contacts. The WhatsApp/dial numbers are the same line in
// international format (Nigeria +234, dropping the leading 0).
const SUPPORT_PHONE_DISPLAY = '0904 842 3033';
const SUPPORT_PHONE_DIAL = '+2349048423033';
const SUPPORT_WHATSAPP = '2349048423033';
const SUPPORT_EMAIL = 'shedrives10@gmail.com';

type ContactOption = {
  id: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  subtitle: string;
  onPress: () => void;
};

function FaqRow({ item, expanded, onToggle }: { item: FaqItem; expanded: boolean; onToggle: () => void }) {
  const press = useAnimatedPress(0.99);

  return (
    <Animated.View style={press.style}>
      <Pressable
        onPress={onToggle}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        style={[styles.faqCard, expanded && styles.faqCardExpanded]}>
        <View style={styles.faqHeader}>
          <Text style={styles.faqQuestion}>{item.question}</Text>
          <Ionicons
            name={expanded ? 'chevron-up' : 'chevron-down'}
            size={18}
            color={Colors.mutedText}
          />
        </View>
        {expanded ? <Text style={styles.faqAnswer}>{item.answer}</Text> : null}
      </Pressable>
    </Animated.View>
  );
}

function ContactRow({ option }: { option: ContactOption }) {
  const press = useAnimatedPress(0.98);

  return (
    <Animated.View style={press.style}>
      <Pressable
        onPress={option.onPress}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        style={styles.contactRow}>
        <View style={styles.contactIcon}>
          <Ionicons name={option.icon} size={20} color={Colors.primary} />
        </View>
        <View style={styles.contactText}>
          <Text style={styles.contactTitle}>{option.title}</Text>
          <Text style={styles.contactSubtitle}>{option.subtitle}</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={Colors.mutedText} />
      </Pressable>
    </Animated.View>
  );
}

export default function SupportScreen() {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const toggleFaq = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const contactOptions: ContactOption[] = [
    {
      id: 'chat',
      icon: 'logo-whatsapp',
      title: 'Chat with us',
      subtitle: 'Message us on WhatsApp — usually replies in minutes',
      onPress: () => {
        // wa.me needs the number in international format, digits only.
        const message = encodeURIComponent("Hi SheDrives, I need help with my ride.");
        Linking.openURL(`https://wa.me/${SUPPORT_WHATSAPP}?text=${message}`);
      },
    },
    {
      id: 'email',
      icon: 'mail-outline',
      title: 'Email us',
      subtitle: SUPPORT_EMAIL,
      onPress: () => Linking.openURL(`mailto:${SUPPORT_EMAIL}`),
    },
    {
      id: 'call',
      icon: 'call-outline',
      title: 'Call us',
      subtitle: SUPPORT_PHONE_DISPLAY,
      onPress: () => Linking.openURL(`tel:${SUPPORT_PHONE_DIAL}`),
    },
  ];

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <StatusBar style="dark" />
      <TabsHeader
        title="Help & Support"
        showBack
        showSos={false}
        onBack={() => router.back()}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        <View style={styles.heroCard}>
          <View style={styles.heroIcon}>
            <Ionicons name="help-buoy-outline" size={28} color={Colors.primary} />
          </View>
          <Text style={styles.heroTitle}>How can we help?</Text>
          <Text style={styles.heroBody}>
            Browse common questions below, or reach out to our team — we're here around the clock.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Frequently asked</Text>
          <View style={styles.list}>
            {FAQ_ITEMS.map((item) => (
              <FaqRow
                key={item.id}
                item={item}
                expanded={expandedId === item.id}
                onToggle={() => toggleFaq(item.id)}
              />
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Contact us</Text>
          <View style={styles.list}>
            {contactOptions.map((option) => (
              <ContactRow key={option.id} option={option} />
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  scroll: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
    gap: Spacing.xl,
  },
  heroCard: {
    padding: Spacing.xl,
    borderRadius: Radius.lg,
    backgroundColor: Colors.pillBackground,
    gap: Spacing.sm,
  },
  heroIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  heroTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 20,
    color: Colors.black,
  },
  heroBody: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.mutedText,
    lineHeight: 20,
  },
  section: {
    gap: Spacing.md,
  },
  sectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: Colors.primary,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  list: {
    gap: Spacing.md,
  },
  faqCard: {
    padding: Spacing.lg,
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#f0e6eb',
    gap: Spacing.sm,
  },
  faqCardExpanded: {
    borderColor: Colors.primary,
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  faqQuestion: {
    flex: 1,
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
  },
  faqAnswer: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
    lineHeight: 20,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.lg,
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#f0e6eb',
  },
  contactIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactText: {
    flex: 1,
    gap: 2,
  },
  contactTitle: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.black,
  },
  contactSubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
  },
});
