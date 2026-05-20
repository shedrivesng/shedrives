import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ScrollView, StyleSheet, View } from 'react-native';
import MapView from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DraggableSheet } from '@/components/home/draggable-sheet';
import { PromoCard } from '@/components/home/promo-card';
import { SafetyBanner } from '@/components/home/safety-banner';
import { SavedPlaceCard } from '@/components/home/saved-place-card';
import { SearchBar } from '@/components/home/search-bar';
import { SosButton } from '@/components/home/sos-button';
import { Spacing } from '@/constants/theme';

const LAGOS_REGION = {
  latitude: 6.5244,
  longitude: 3.3792,
  latitudeDelta: 0.05,
  longitudeDelta: 0.05,
};

const SHEET_COLLAPSED = 300;
const SHEET_EXPANDED = 540;

export default function HomeScreen() {
  const openSearch = () => router.push('/search');

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <MapView style={StyleSheet.absoluteFillObject} initialRegion={LAGOS_REGION} />

      <SafeAreaView edges={['top']} pointerEvents="box-none" style={styles.topOverlay}>
        <View style={styles.sosRow} pointerEvents="box-none">
          <SosButton />
        </View>
        <SearchBar onPress={openSearch} onHistoryPress={openSearch} />
      </SafeAreaView>

      <View style={styles.sheetWrap} pointerEvents="box-none">
        <DraggableSheet collapsedHeight={SHEET_COLLAPSED} expandedHeight={SHEET_EXPANDED}>
          <View style={styles.placesRow}>
            <SavedPlaceCard icon="home" title="Home" subtitle="Saved place" />
            <SavedPlaceCard icon="briefcase" title="Work" subtitle="Saved place" />
          </View>

          <SafetyBanner />

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.promoRow}>
            <PromoCard
              title="Upgrade to Premium"
              subtitle="Exclusive luxury rides"
              icon="star"
              variant="light"
            />
            <PromoCard
              title="Refer a friend"
              subtitle="Get ₦100 in credits per referral"
              icon="gift"
              variant="pink"
            />
          </ScrollView>
        </DraggableSheet>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topOverlay: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.md,
    gap: Spacing.md,
  },
  sosRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  sheetWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  placesRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  promoRow: {
    gap: Spacing.md,
    paddingRight: Spacing.xl,
  },
});
