import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

import { RecentPlaceItem } from '@/components/search/recent-place-item';
import {
  ScheduleTimeSheet,
  type SchedulePayload,
} from '@/components/schedule/schedule-time-sheet';
import { resolvePlace, searchPlaces, type PlaceSuggestion } from '@/lib/location';
import {
  addRecentPlace,
  getRecentPlaces,
  removeRecentPlace,
  type RecentPlace,
} from '@/lib/recent-places';

type PickedPlace = {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
};

export default function ScheduleRideScreen() {
  const [query, setQuery] = useState('');
  const [recents, setRecents] = useState<RecentPlace[]>([]);
  const [results, setResults] = useState<PlaceSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<PickedPlace | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    getRecentPlaces().then(setRecents);
  }, []);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 3) {
      setResults([]);
      setSearching(false);
      setError(null);
      abortRef.current?.abort();
      return;
    }
    setSearching(true);
    const handle = setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const found = await searchPlaces(q, controller.signal);
        setResults(found);
        setError(null);
      } catch (e) {
        if ((e as Error)?.name !== 'AbortError') {
          setError(e instanceof Error ? e.message : 'Search failed.');
          setResults([]);
        }
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(handle);
  }, [query]);

  const pick = async (place: PickedPlace) => {
    // Resolve coordinates (Google Autocomplete omits them); recents already have.
    const resolved =
      place.latitude === 0 && place.longitude === 0 ? await resolvePlace(place) : place;
    await addRecentPlace(resolved);
    setPicked(resolved);
  };

  const removeRecent = async (id: string) => {
    setRecents(await removeRecentPlace(id));
  };

  const handleContinue = (payload: SchedulePayload) => {
    if (!picked) return;
    const place = picked;
    setPicked(null);
    router.replace({
      pathname: '/booking',
      params: {
        destLabel: place.name,
        destAddress: place.address,
        destLat: String(place.latitude),
        destLng: String(place.longitude),
        scheduled: '1',
        windowLabel: payload.windowLabel,
        dayGroup: payload.dayGroup,
        scheduledFor: payload.scheduledFor,
      },
    } as Href);
  };

  const showingResults = query.trim().length >= 3;

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color={Colors.black} />
        </Pressable>
        <View style={styles.headerTitleWrap}>
          <Ionicons name="calendar-outline" size={16} color={Colors.primary} />
          <Text style={styles.headerTitle}>Scheduled ride</Text>
        </View>
      </View>

      <View style={styles.searchWrap}>
        <View style={styles.searchField}>
          <Ionicons name="search" size={18} color={Colors.primary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Where to?"
            placeholderTextColor={Colors.mutedText}
            style={styles.input}
            autoFocus
            returnKeyType="search"
          />
          {query.length > 0 ? (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={Colors.mutedText} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {showingResults ? (
          searching ? (
            <View style={styles.inlineRow}>
              <ActivityIndicator color={Colors.primary} />
            </View>
          ) : error ? (
            <Text style={styles.emptyText}>{error}</Text>
          ) : results.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No places found.</Text>
            </View>
          ) : (
            results.map((place) => (
              <RecentPlaceItem
                key={place.id}
                name={place.name}
                address={place.address}
                icon={place.icon}
                onPress={() => pick(place)}
              />
            ))
          )
        ) : recents.length > 0 ? (
          <>
            <Text style={styles.sectionLabel}>Recent</Text>
            {recents.map((place) => (
              <RecentPlaceItem
                key={place.id}
                name={place.name}
                address={place.address}
                icon="time-outline"
                onPress={() => pick(place)}
                onRemove={() => removeRecent(place.id)}
              />
            ))}
          </>
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>Search for where you want to go.</Text>
          </View>
        )}
      </ScrollView>

      <ScheduleTimeSheet
        visible={picked !== null}
        destAddress={picked?.address}
        onClose={() => setPicked(null)}
        onContinue={handleContinue}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  backButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 18,
    color: Colors.black,
  },
  searchWrap: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  searchField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.md,
  },
  input: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.black,
    padding: 0,
  },
  scroll: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  sectionLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.mutedText,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
    paddingHorizontal: Spacing.sm,
  },
  inlineRow: {
    paddingVertical: Spacing.xl,
    alignItems: 'center',
  },
  emptyState: {
    paddingVertical: Spacing.xxxl,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.mutedText,
    textAlign: 'center',
    paddingHorizontal: Spacing.lg,
  },
});
