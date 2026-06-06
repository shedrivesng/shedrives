import { router, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DraggableSheet } from '@shedrives/ui/components/shared/draggable-sheet';
import { PromoCard } from '@/components/home/promo-card';
import { SafetyBanner } from '@/components/home/safety-banner';
import { SavedPlaceCard } from '@/components/home/saved-place-card';
import { SearchBar } from '@/components/home/search-bar';
import { MapBackground } from '@shedrives/ui/components/map/map-background';
import { LocationPermissionSheet } from '@shedrives/ui/components/shared/location-permission-sheet';
import { SosButton } from '@shedrives/ui/components/shared/sos-button';
import { Spacing } from '@shedrives/ui/constants/theme';
import { SAVED_PLACES_SEED, type SavedPlace } from '@/data/profile';

const HOME_PINS = SAVED_PLACES_SEED.slice(0, 2);

// Module-scoped so the first-run location prompt shows only once per session.
let locationPromptShown = false;

function bookPlace(place: SavedPlace) {
  router.push({
    pathname: '/booking',
    params: { destLabel: place.label, destAddress: place.address },
  } as Href);
}

const SHEET_COLLAPSED = 200;
const SHEET_EXPANDED = 350;

export default function HomeScreen() {
  const openSearch = () => router.push('/search');
  const openSchedule = () => router.push('/schedule-ride');

  const [locationSheetVisible, setLocationSheetVisible] = useState(false);

  // Show the location permission sheet once on first load, like the driver app.
  useEffect(() => {
    if (!locationPromptShown) {
      locationPromptShown = true;
      const timer = setTimeout(() => setLocationSheetVisible(true), 300);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleLocationAllow = useCallback(() => {
    setLocationSheetVisible(false);
    // TODO: request the real OS location permission here with expo-location.
  }, []);

  const handleLocationClose = useCallback(() => setLocationSheetVisible(false), []);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <MapBackground />

      <SafeAreaView edges={['top']} pointerEvents="box-none" style={styles.topOverlay}>
        <View style={styles.sosRow} pointerEvents="box-none">
          <SosButton />
        </View>
        <SearchBar onPress={openSearch} onSchedulePress={openSchedule} />
      </SafeAreaView>

      <View style={styles.sheetWrap} pointerEvents="box-none">
        <DraggableSheet collapsedHeight={SHEET_COLLAPSED} expandedHeight={SHEET_EXPANDED}>
          <View style={styles.placesRow}>
            {HOME_PINS.map((place) => (
              <SavedPlaceCard
                key={place.id}
                icon={place.icon}
                title={place.label}
                subtitle="Saved place"
                onPress={() => bookPlace(place)}
              />
            ))}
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

      <LocationPermissionSheet
        visible={locationSheetVisible}
        onClose={handleLocationClose}
        onAllow={handleLocationAllow}
        subtitle="We need your location to find rides near you."
      />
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
