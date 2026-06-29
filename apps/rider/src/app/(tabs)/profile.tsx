import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useFocusEffect, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getMyProfile, getRiderStats, signOut } from '@shedrives/api';
import { MenuItem } from '@/components/profile/menu-item';
import { StatCard } from '@/components/profile/stat-card';
import { TabsHeader } from '@/components/shared/tabs-header';
import { OutlineButton } from '@shedrives/ui/components/ui/outline-button';
import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';
import { setTrustedContacts } from '@shedrives/ui/lib/trusted-contacts';
import { usePullRefresh } from '@shedrives/ui/lib/use-pull-refresh';
import { PROFILE_MENU } from '@/data/profile';

export default function ProfileScreen() {
  const [loggingOut, setLoggingOut] = useState(false);
  const [name, setName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  // Gate the name/avatar render until the real profile has loaded, so we never
  // flash a placeholder name before the actual one arrives.
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [stats, setStats] = useState({ totalRides: 0, totalReviews: 0 });

  const loadProfile = useCallback(async () => {
    try {
      const p = await getMyProfile();
      if (p) {
        setName(p.full_name ?? '');
        setAvatarUrl(p.avatar_url);
      }
    } catch {
      /* non-fatal; header just shows a fallback */
    } finally {
      setProfileLoaded(true);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const loadStats = useCallback(async () => {
    try {
      const s = await getRiderStats();
      setStats(s);
    } catch {
      /* keep current stats */
    }
  }, []);

  // Refresh stats on focus so a just-completed/rated ride is reflected.
  useFocusEffect(
    useCallback(() => {
      loadStats();
    }, [loadStats]),
  );

  const { refreshing, onRefresh } = usePullRefresh(
    useCallback(async () => {
      await Promise.all([loadProfile(), loadStats()]);
    }, [loadProfile, loadStats]),
  );

  const doLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await signOut();
    } catch {
      // Even if the network call fails, clear local state and bounce to the
      // start — the device session is cleared by signOut regardless.
    } finally {
      setTrustedContacts([]); // don't leak this user's contacts into the next session
      router.replace('/login');
    }
  };

  const confirmLogout = () => {
    Alert.alert('Log out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: doLogout },
    ]);
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <StatusBar style="dark" />
      <TabsHeader title="Profile" />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }>
        <View style={styles.avatarBlock}>
          {/* Read-only: the profile picture is the user's verification photo,
              set once during sign-up. There is no add/change/remove here. */}
          <View style={styles.avatarRing}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatar} contentFit="cover" />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback]}>
                <Ionicons name="person" size={44} color={Colors.primary} />
              </View>
            )}
          </View>

          {profileLoaded ? (
            <Text style={styles.name}>{name || 'SheDrives Rider'}</Text>
          ) : (
            <ActivityIndicator color={Colors.primary} style={styles.nameLoader} />
          )}
        </View>

        {/* TOTAL RIDES = completed rides; TOTAL REVIEWS = ratings this rider
            has given. Both come from the backend (getRiderStats). */}
        <View style={styles.statsRow}>
          <StatCard label="RIDES COMPLETED" value={stats.totalRides} />
          <StatCard label="TOTAL REVIEWS" value={stats.totalReviews} />
        </View>

        <View style={styles.menuList}>
          {PROFILE_MENU.map((entry) => (
            <MenuItem
              key={entry.id}
              icon={entry.icon}
              title={entry.title}
              subtitle={entry.subtitle}
              onPress={() => router.push(entry.route as Href)}
            />
          ))}
        </View>

        <View style={styles.logoutWrap}>
          <OutlineButton
            label={loggingOut ? 'Logging out…' : 'Logout'}
            tone="danger"
            fullWidth
            onPress={confirmLogout}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const AVATAR_SIZE = 96;
const RING_PADDING = 4;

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
  avatarBlock: {
    alignItems: 'center',
    gap: Spacing.md,
    paddingTop: Spacing.md,
  },
  avatarRing: {
    width: AVATAR_SIZE + RING_PADDING * 2,
    height: AVATAR_SIZE + RING_PADDING * 2,
    borderRadius: (AVATAR_SIZE + RING_PADDING * 2) / 2,
    borderWidth: 2,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
  },
  avatarFallback: {
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    fontFamily: Fonts.extraBold,
    fontSize: 22,
    color: Colors.black,
  },
  nameLoader: {
    height: 28, // match the name's line height so the layout doesn't jump
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  menuList: {
    gap: Spacing.md,
  },
  logoutWrap: {
    paddingTop: Spacing.md,
  },
});
