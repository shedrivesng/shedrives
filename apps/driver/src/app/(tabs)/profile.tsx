import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OutlineButton } from '@shedrives/ui/components/ui/outline-button';
import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';

import { MenuItem } from '@/components/profile/menu-item';
import { ProfileSkeleton } from '@/components/profile/profile-skeleton';
import { StatCard } from '@/components/profile/stat-card';
import { DriverHeader } from '@/components/shared/driver-header';
import { Entrance } from '@/components/shared/entrance';
import { driverProfile, profileMenu } from '@/data/profile';

const AVATAR_SOURCE = require('@/assets/images/placeholder.webp');

export default function ProfileTab() {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 900);
    return () => clearTimeout(t);
  }, []);

  const handleSos = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    // TODO: trigger SOS
  }, []);
  const handleMenuTap = useCallback((route?: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (route) router.push(route as Href);
  }, []);
  const handleLogout = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // TODO: logout flow
  }, []);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <SafeAreaView edges={['top']}>
        <DriverHeader title="Profile" onSos={handleSos} />
      </SafeAreaView>

      {loading ? (
        <ProfileSkeleton />
      ) : (
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        <Entrance delay={0} style={styles.avatarBlock}>
          <View style={styles.avatarRing}>
            <Image source={AVATAR_SOURCE} style={styles.avatar} contentFit="cover" />
            <View style={styles.verifiedBadge}>
              <Ionicons name="checkmark" size={14} color={Colors.white} />
            </View>
          </View>

          <Text style={styles.name}>{driverProfile.name}</Text>

          <View style={styles.tierRow}>
            <View style={styles.tierBadge}>
              <Text style={styles.tierText}>{driverProfile.tier}</Text>
            </View>
            {driverProfile.verified ? (
              <>
                <View style={styles.dot} />
                <Text style={styles.verifiedText}>Verified Member</Text>
              </>
            ) : null}
          </View>
        </Entrance>

        <Entrance delay={80} style={styles.statsRow}>
          <StatCard label="TOTAL RIDES" value={driverProfile.stats.totalRides} />
          <StatCard label="TOTAL RATINGS" value={driverProfile.stats.impact} accent />
        </Entrance>

        <Entrance delay={160} style={styles.menuList}>
          {profileMenu.map((entry) => (
            <MenuItem
              key={entry.id}
              icon={entry.icon}
              title={entry.title}
              subtitle={entry.subtitle}
              onPress={() => handleMenuTap(entry.route)}
            />
          ))}
        </Entrance>

        <Entrance delay={240} style={styles.logoutWrap}>
          <OutlineButton
            label="Logout"
            leadingIcon="log-out-outline"
            fullWidth
            onPress={handleLogout}
          />
        </Entrance>
      </ScrollView>
      )}
    </View>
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
  },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
  },
  verifiedBadge: {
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
  tierRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  tierBadge: {
    backgroundColor: Colors.pillBackground,
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    borderRadius: 999,
  },
  tierText: {
    fontFamily: Fonts.bold,
    fontSize: 11,
    color: Colors.primary,
    letterSpacing: 0.6,
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: Colors.mutedText,
  },
  verifiedText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.mutedText,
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
