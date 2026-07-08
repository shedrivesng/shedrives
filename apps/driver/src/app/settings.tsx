import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  deleteMyAccount,
  getDriverStats,
  getEmailUpdatesPref,
  setEmailUpdatesPref,
  type DriverStats,
} from '@shedrives/api';
import { DeleteAccountSection } from '@shedrives/ui/components/shared/delete-account-section';
import { ScreenHeader } from '@shedrives/ui/components/shared/screen-header';
import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';
import { usePullRefresh } from '@shedrives/ui/lib/use-pull-refresh';

import { SettingToggleRow } from '@/components/profile/setting-toggle-row';
import { StatCard } from '@/components/profile/stat-card';
import { loadSettings, saveSettings } from '@/lib/settings-store';
import {
  notificationToggles,
  preferenceToggles,
  type SettingToggle,
} from '@/data/settings';

function initialToggleState(...groups: SettingToggle[][]) {
  const initial: Record<string, boolean> = {};
  for (const group of groups) {
    for (const t of group) initial[t.id] = t.defaultValue;
  }
  return initial;
}

export default function SettingsScreen() {
  const [toggles, setToggles] = useState<Record<string, boolean>>(() =>
    initialToggleState(notificationToggles, preferenceToggles)
  );
  // Until the persisted prefs load, hold off on writing back so we don't
  // overwrite stored values with the initial defaults.
  const [hydrated, setHydrated] = useState(false);
  const [stats, setStats] = useState<DriverStats | null>(null);

  const loadStats = useCallback(async () => {
    try {
      const s = await getDriverStats();
      setStats(s);
    } catch {
      /* keep current stats */
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadStats();
    }, [loadStats]),
  );

  const { refreshing, onRefresh } = usePullRefresh(loadStats);

  // Load persisted preferences once. Stored toggles are merged OVER the defaults
  // so toggles added in a later release still pick up their default value.
  useEffect(() => {
    let active = true;
    loadSettings().then((stored) => {
      if (!active) return;
      if (stored) {
        setToggles((prev) => ({ ...prev, ...stored.toggles }));
      }
      setHydrated(true);
    });
    // The email pref's truth lives in Supabase (profiles.email_updates) so the
    // backend can check it before sending. Pull it on mount; if we're offline
    // the last-known local value keeps rendering.
    getEmailUpdatesPref()
      .then((enabled) => {
        if (active) setToggles((prev) => ({ ...prev, email: enabled }));
      })
      .catch(() => {
        /* offline: keep the local value */
      });
    return () => {
      active = false;
    };
  }, []);

  // Persist whenever a preference changes (after the initial hydrate).
  useEffect(() => {
    if (!hydrated) return;
    saveSettings({ toggles });
  }, [hydrated, toggles]);

  const setToggle = (id: string) => (next: boolean) => {
    setToggles((prev) => ({ ...prev, [id]: next })); // optimistic: flip right away
    if (id === 'email') {
      setEmailUpdatesPref(next).catch(() => {
        setToggles((prev) => ({ ...prev, [id]: !next })); // server save failed — flip back
        Alert.alert('Could not save', 'Check your connection and try again.');
      });
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <ScreenHeader title="Settings" onBack={() => router.back()} />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }>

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
        
        {/* Language / i18n is deferred - it needs a full translation system.
            Re-enable the Language section + Dropdown once that's built. */}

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
