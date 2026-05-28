import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TabsHeader } from '@/components/shared/tabs-header';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { LANGUAGES, SETTING_TOGGLES, type SettingToggle } from '@/data/profile';
import { useAnimatedPress } from '@shedrives/ui/hooks/use-animated-press';

type ToggleRowProps = {
  item: SettingToggle;
  value: boolean;
  onValueChange: (next: boolean) => void;
};

function ToggleRow({ item, value, onValueChange }: ToggleRowProps) {
  return (
    <View style={styles.row}>
      <View style={styles.iconCircle}>
        <Ionicons name={item.icon} size={20} color={Colors.primary} />
      </View>
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{item.title}</Text>
        <Text style={styles.rowSubtitle}>{item.subtitle}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: Colors.inactiveDot, true: Colors.primary }}
        thumbColor={Colors.white}
        ios_backgroundColor={Colors.inactiveDot}
      />
    </View>
  );
}

type LinkRowProps = {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  value: string;
  onPress: () => void;
};

function LinkRow({ icon, title, value, onPress }: LinkRowProps) {
  const press = useAnimatedPress(0.98);

  return (
    <Animated.View style={press.style}>
      <Pressable
        onPress={onPress}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        style={styles.row}>
        <View style={styles.iconCircle}>
          <Ionicons name={icon} size={20} color={Colors.primary} />
        </View>
        <View style={styles.rowText}>
          <Text style={styles.rowTitle}>{title}</Text>
          <Text style={styles.rowSubtitle}>{value}</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={Colors.mutedText} />
      </Pressable>
    </Animated.View>
  );
}

export default function SettingsScreen() {
  const [values, setValues] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(SETTING_TOGGLES.map((t) => [t.id, t.defaultValue]))
  );

  const setValue = (id: string) => (next: boolean) =>
    setValues((prev) => ({ ...prev, [id]: next }));

  const currentLanguage = LANGUAGES[0];

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <StatusBar style="dark" />
      <TabsHeader
        title="Settings"
        showBack
        showSos={false}
        onBack={() => router.back()}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        <Text style={styles.intro}>
          Manage how SheDrives notifies you and keeps your account secure.
        </Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Preferences</Text>
          <View style={styles.list}>
            <LinkRow
              icon="globe-outline"
              title="Language"
              value={`${currentLanguage.name} (${currentLanguage.region})`}
              onPress={() => router.push('/profile/language' as Href)}
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notifications & security</Text>
          <View style={styles.list}>
            {SETTING_TOGGLES.map((toggle) => (
              <ToggleRow
                key={toggle.id}
                item={toggle}
                value={values[toggle.id]}
                onValueChange={setValue(toggle.id)}
              />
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
  intro: {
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.lg,
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#f0e6eb',
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.black,
  },
  rowSubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
  },
});
