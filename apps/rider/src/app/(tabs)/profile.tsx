import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getMyProfile, getRiderStats, removeAvatar, signOut, uploadAvatar } from '@shedrives/api';
import { MenuItem } from '@/components/profile/menu-item';
import { StatCard } from '@/components/profile/stat-card';
import { TabsHeader } from '@/components/shared/tabs-header';
import { OutlineButton } from '@shedrives/ui/components/ui/outline-button';
import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';
import { setTrustedContacts } from '@shedrives/ui/lib/trusted-contacts';
import { usePullRefresh } from '@shedrives/ui/lib/use-pull-refresh';
import { PROFILE_MENU, USER_PROFILE } from '@/data/profile';

export default function ProfileScreen() {
  const [loggingOut, setLoggingOut] = useState(false);
  const [name, setName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarBusy, setAvatarBusy] = useState(false);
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

  const pickAndUpload = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', 'Allow photo access to set a profile photo.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
      base64: true,
    });
    const asset = res.assets?.[0];
    if (res.canceled || !asset?.base64) return;

    setAvatarBusy(true);
    try {
      const url = await uploadAvatar({ base64: asset.base64, contentType: asset.mimeType ?? 'image/jpeg' });
      setAvatarUrl(url);
    } catch (e) {
      Alert.alert('Upload failed', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setAvatarBusy(false);
    }
  };

  const removePhoto = async () => {
    setAvatarBusy(true);
    try {
      await removeAvatar();
      setAvatarUrl(null);
    } catch (e) {
      Alert.alert('Could not remove photo', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setAvatarBusy(false);
    }
  };

  const onAvatarPress = () => {
    if (avatarBusy) return;
    Alert.alert(
      'Profile photo',
      undefined,
      avatarUrl
        ? [
            { text: 'Change photo', onPress: pickAndUpload },
            { text: 'Remove photo', style: 'destructive', onPress: removePhoto },
            { text: 'Cancel', style: 'cancel' },
          ]
        : [
            { text: 'Choose from Library', onPress: pickAndUpload },
            { text: 'Cancel', style: 'cancel' },
          ],
    );
  };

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
          <Pressable style={styles.avatarRing} onPress={onAvatarPress}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatar} contentFit="cover" />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback]}>
                <Ionicons name="person" size={44} color={Colors.primary} />
              </View>
            )}
            {avatarBusy ? (
              <View style={[styles.avatar, styles.avatarBusy]}>
                <ActivityIndicator color={Colors.white} />
              </View>
            ) : null}
            <View style={styles.cameraButton}>
              <Ionicons name="camera" size={14} color={Colors.white} />
            </View>
          </Pressable>

          <Text style={styles.name}>{name || USER_PROFILE.name}</Text>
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
            leadingIcon="log-out-outline"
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
  avatarBusy: {
    position: 'absolute',
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.white,
  },
  name: {
    fontFamily: Fonts.extraBold,
    fontSize: 22,
    color: Colors.black,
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
