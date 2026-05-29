import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@shedrives/ui/components/auth/app-header';
import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';

import { StatCard } from '@/components/profile/stat-card';
import { Dropdown } from '@/components/shared/dropdown';
import { drivingStats } from '@/data/settings';

const LANGUAGES = [
  'English (UK)',
  'English (Nigeria)',
  'Hausa',
  'Yoruba',
  'Igbo',
] as const;

export default function SettingsScreen() {
  const [language, setLanguage] = useState<string>('English (UK)');

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <AppHeader showBack onBack={() => router.back()} />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Settings</Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Driving Stats</Text>
          <View style={styles.statsRow}>
            <StatCard label="COMPLETED" value={drivingStats.ridesCompleted} />
            <StatCard label="CANCELED" value={drivingStats.ridesCanceled} />
            <StatCard label="RATING" value={drivingStats.rating.toFixed(2)} />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Language</Text>
          <Dropdown value={language} options={LANGUAGES} onChange={setLanguage} />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Preferences</Text>
          <Text style={styles.placeholder}>
            Notifications and app preferences will appear here.
          </Text>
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
    paddingBottom: Spacing.xl,
    gap: Spacing.xl,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 28,
    color: Colors.black,
  },
  section: {
    gap: Spacing.md,
  },
  sectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.black,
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
