import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MapBackground } from '@shedrives/ui/components/map/map-background';
import { SosButton } from '@shedrives/ui/components/shared/sos-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

import { todayStats } from '@/data/home';

export default function DriverHomeTab() {
  const [online, setOnline] = useState(false);

  const toggleOnline = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setOnline((v) => !v);
  }, []);

  const openMenu = useCallback(() => {
    Haptics.selectionAsync();
    router.push('/(tabs)/profile');
  }, []);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <MapBackground />

      <SafeAreaView edges={['top']} pointerEvents="box-none" style={styles.topOverlay}>
        <View style={styles.topRow} pointerEvents="box-none">
          <Pressable onPress={openMenu} style={styles.iconCircle} hitSlop={8}>
            <Ionicons name="menu" size={22} color={Colors.black} />
          </Pressable>

          <View style={styles.earningsBadge}>
            <Text style={styles.earningsValue}>{todayStats.earnings}</Text>
            <Text style={styles.earningsLabel}>Today</Text>
          </View>

          <SosButton />
        </View>
      </SafeAreaView>

      <SafeAreaView edges={['bottom']} pointerEvents="box-none" style={styles.bottomOverlay}>
        <Pressable
          onPress={toggleOnline}
          style={[styles.cta, online ? styles.ctaOffline : styles.ctaOnline]}>
          <Text style={[styles.ctaText, online && styles.ctaTextOffline]}>
            {online ? 'Go offline' : 'Go online'}
          </Text>
        </Pressable>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  topOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  earningsBadge: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.xs,
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  earningsValue: {
    fontFamily: Fonts.extraBold,
    fontSize: 16,
    color: Colors.black,
  },
  earningsLabel: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.mutedText,
  },
  bottomOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.md,
  },
  cta: {
    height: 56,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  ctaOnline: {
    backgroundColor: Colors.primary,
  },
  ctaOffline: {
    backgroundColor: Colors.darkGray,
  },
  ctaText: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.white,
    letterSpacing: 0.3,
  },
  ctaTextOffline: {
    color: Colors.white,
  },
});
