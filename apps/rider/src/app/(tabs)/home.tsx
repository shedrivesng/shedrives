import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { cancelRide, getMyActiveRide, listSavedPlaces, type SavedPlace } from '@shedrives/api';
import { DraggableSheet } from '@shedrives/ui/components/shared/draggable-sheet';
import { PromoCard } from '@/components/home/promo-card';
import { SafetyBanner } from '@/components/home/safety-banner';
import { SavedPlaceCard } from '@/components/home/saved-place-card';
import { SearchBar } from '@/components/home/search-bar';
import { MapBackground, type MapBackgroundHandle } from '@shedrives/ui/components/map/map-background';
import { PulseMarker } from '@shedrives/ui/components/map/pulse-marker';
import { LocationPermissionSheet } from '@shedrives/ui/components/shared/location-permission-sheet';
import { SosButton } from '@shedrives/ui/components/shared/sos-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import { getCurrentLocation, hasLocationPermission } from '@/lib/location';
import { riderRideRedirect } from '@/lib/ride-routing';
import { useLiveLocation } from '@/lib/use-live-location';

type SavedIcon = React.ComponentProps<typeof Ionicons>['name'];

function iconForSaved(label: string): SavedIcon {
  const l = label.trim().toLowerCase();
  if (l === 'home') return 'home-outline';
  if (l === 'work' || l === 'office') return 'briefcase-outline';
  if (l === 'gym') return 'barbell-outline';
  if (l === 'school' || l === 'university') return 'school-outline';
  return 'bookmark-outline';
}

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
  const [savedPlaces, setSavedPlaces] = useState<SavedPlace[]>([]);
  const live = useLiveLocation();
  const mapRef = useRef<MapBackgroundHandle>(null);

  // Load saved places on focus so newly-added ones show up.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      listSavedPlaces()
        .then((rows) => {
          if (active) setSavedPlaces(rows.slice(0, 2));
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }, []),
  );

  // Resume an in-flight ride: if the rider has a confirmed ride (driver accepted
  // onward), pull them back into it — chat while waiting, the map once started —
  // even if they'd left the app entirely. Pre-acceptance ('requested') rides are
  // left alone; pinning only begins once a driver confirms.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      getMyActiveRide()
        .then((ride) => {
          if (!active || !ride) return;
          // A still-'requested' ride means the rider abandoned the booking before
          // a driver accepted (e.g. closed the app while we were finding one) —
          // cancel it so it never reaches a driver, and leave them on home.
          if (ride.status === 'requested') {
            cancelRide(ride.id).catch(() => {});
            return;
          }
          // Otherwise pull them back into the confirmed ride (chat or map).
          const redirect = riderRideRedirect(ride, 'home');
          if (redirect) router.replace(redirect);
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }, []),
  );

  // Only prompt when location isn't already granted. Once the OS grants it the
  // status sticks, so the sheet won't reappear on later visits.
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    hasLocationPermission().then((granted) => {
      if (active && !granted) {
        timer = setTimeout(() => setLocationSheetVisible(true), 300);
      }
    });
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  const handleLocationAllow = useCallback(() => {
    setLocationSheetVisible(false);
    // Trigger the real OS location prompt.
    getCurrentLocation().catch(() => {});
  }, []);

  const handleLocationClose = useCallback(() => setLocationSheetVisible(false), []);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <MapBackground ref={mapRef} centerOn={live}>
        {live ? <PulseMarker coordinate={live} /> : null}
      </MapBackground>

      <Pressable
        style={styles.locateBtn}
        onPress={() => mapRef.current?.recenter()}
        hitSlop={8}>
        <Ionicons name="locate" size={20} color={Colors.primary} />
      </Pressable>

      <SafeAreaView edges={['top']} pointerEvents="box-none" style={styles.topOverlay}>
        <View style={styles.sosRow} pointerEvents="box-none">
          <SosButton />
        </View>
        <SearchBar onPress={openSearch} onSchedulePress={openSchedule} />
      </SafeAreaView>

      <View style={styles.sheetWrap} pointerEvents="box-none">
        <DraggableSheet collapsedHeight={SHEET_COLLAPSED} expandedHeight={SHEET_EXPANDED}>
          {savedPlaces.length > 0 ? (
            <View style={styles.placesRow}>
              {savedPlaces.map((place) => (
                <SavedPlaceCard
                  key={place.id}
                  icon={iconForSaved(place.label)}
                  title={place.label}
                  subtitle="Saved place"
                  onPress={() => bookPlace(place)}
                />
              ))}
            </View>
          ) : (
            <Pressable
              style={styles.savedPrompt}
              onPress={() => router.push('/profile/saved-places' as Href)}>
              <Ionicons name="bookmark-outline" size={18} color={Colors.mutedText} />
              <Text style={styles.savedPromptText}>Add your saved places to book with ease</Text>
              <Ionicons name="chevron-forward" size={16} color={Colors.mutedText} />
            </Pressable>
          )}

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
  // Floating recenter button, parked just above the collapsed sheet.
  locateBtn: {
    position: 'absolute',
    right: Spacing.xl,
    bottom: SHEET_COLLAPSED + Spacing.md,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  placesRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  savedPrompt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.pillBackground,
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    opacity: 0.85,
  },
  savedPromptText: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.mutedText,
  },
  promoRow: {
    gap: Spacing.md,
    paddingRight: Spacing.xl,
  },
});
