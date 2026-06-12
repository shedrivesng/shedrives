import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { deleteMyAccount, getDriverStats, type DriverStats } from '@shedrives/api';
import { DeleteAccountSection } from '@shedrives/ui/components/shared/delete-account-section';
import { ScreenHeader } from '@shedrives/ui/components/shared/screen-header';
import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';

import { SettingToggleRow } from '@/components/profile/setting-toggle-row';
import { StatCard } from '@/components/profile/stat-card';
import { Dropdown } from '@/components/shared/dropdown';
import {
  accountToggles,
  notificationToggles,
  preferenceToggles,
  type SettingToggle,
} from '@/data/settings';

const LANGUAGES = [
  'English (UK)',
  'English (Nigeria)',
  'Hausa',
  'Yoruba',
  'Igbo',
] as const;

function initialToggleState(...groups: SettingToggle[][]) {
  const initial: Record<string, boolean> = {};
  for (const group of groups) {
    for (const t of group) initial[t.id] = t.defaultValue;
  }
  return initial;
}

export default function SettingsScreen() {
  const [language, setLanguage] = useState<string>('English (UK)');
  const [toggles, setToggles] = useState<Record<string, boolean>>(() =>
    initialToggleState(accountToggles, notificationToggles, preferenceToggles)
  );
  const [stats, setStats] = useState<DriverStats | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getDriverStats()
        .then((s) => {
          if (active) setStats(s);
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }, []),
  );

  const setToggle = (id: string) => (next: boolean) => {
    setToggles((prev) => ({ ...prev, [id]: next }));
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <ScreenHeader title="Settings" onBack={() => router.back()} />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account & Security</Text>
          {accountToggles.map((t) => (
            <SettingToggleRow
              key={t.id}
              icon={t.icon}
              title={t.title}
              subtitle={t.subtitle}
              value={toggles[t.id]}
              onValueChange={setToggle(t.id)}
            />
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notifications</Text>
          {notificationToggles.map((t) => (
            <SettingToggleRow
              key={t.id}
              icon={t.icon}
              title={t.title}
              subtitle={t.subtitle}
              value={toggles[t.id]}
              onValueChange={setToggle(t.id)}
            />
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Preferences</Text>
          {preferenceToggles.map((t) => (
            <SettingToggleRow
              key={t.id}
              icon={t.icon}
              title={t.title}
              subtitle={t.subtitle}
              value={toggles[t.id]}
              onValueChange={setToggle(t.id)}
            />
          ))}
        </View>
        
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Language</Text>
          <Dropdown value={language} options={LANGUAGES} onChange={setLanguage} />
        </View>
        
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Driving Stats</Text>
          <View style={styles.statsRow}>
            <StatCard label="COMPLETED" value={String(stats?.completed ?? 0)} />
            <StatCard label="CANCELED" value={String(stats?.cancelled ?? 0)} />
            <StatCard
              label="RATING"
              value={(stats?.rating ?? 0).toFixed(2)}
            />
          </View>
        </View>

        <DeleteAccountSection
          onDelete={async () => {
            await deleteMyAccount();
            router.replace('/welcome');
          }}
        />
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
    paddingBottom: Spacing.xl,
    gap: Spacing.xl,
  },
  section: {
    gap: Spacing.md,
  },
  sectionTitle: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.darkGray,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  placeholder: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: Colors.mutedText,
  },
});
