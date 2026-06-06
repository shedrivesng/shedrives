import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MenuItem } from '@/components/profile/menu-item';
import { StatCard } from '@/components/profile/stat-card';
import { TabsHeader } from '@/components/shared/tabs-header';
import { OutlineButton } from '@shedrives/ui/components/ui/outline-button';
import { Colors, Fonts, Spacing } from '@shedrives/ui/constants/theme';
import { PROFILE_MENU, USER_PROFILE } from '@/data/profile';

const AVATAR_SOURCE: number | null = require('@/assets/images/placeholder.webp');

export default function ProfileScreen() {
  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <StatusBar style="dark" />
      <TabsHeader title="Profile" />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        <View style={styles.avatarBlock}>
          <View style={styles.avatarRing}>
            {AVATAR_SOURCE ? (
              <Image source={AVATAR_SOURCE} style={styles.avatar} contentFit="cover" />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback]}>
                <Ionicons name="person" size={48} color={Colors.mutedText} />
              </View>
            )}
            <Pressable
              onPress={() => { /* TODO: photo picker */ }}
              hitSlop={6}
              style={styles.cameraButton}>
              <Ionicons name="checkmark-outline" size={14} color={Colors.white} />
            </Pressable>
          </View>

          <Text style={styles.name}>{USER_PROFILE.name}</Text>

          <View style={styles.tierRow}>
            <View style={styles.tierBadge}>
              <Text style={styles.tierText}>{USER_PROFILE.tier}</Text>
            </View>
            {USER_PROFILE.verified ? (
              <>
                <View style={styles.dot} />
                <Text style={styles.verifiedText}>Verified Member</Text>
              </>
            ) : null}
          </View>
        </View>

        <View style={styles.statsRow}>
          <StatCard label="TOTAL RIDES" value={USER_PROFILE.stats.totalRides} />
          <StatCard label="TOTAL REVIEWS" value={USER_PROFILE.stats.totalReviews} />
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
            label="Logout"
            leadingIcon="log-out-outline"
            tone="danger"
            fullWidth
            onPress={() => {
              /* TODO: logout flow */
            }}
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
    backgroundColor: Colors.lightGray,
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
    backgroundColor: Colors.success,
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
