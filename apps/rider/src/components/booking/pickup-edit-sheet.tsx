import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';
import {
  getCurrentLocation,
  resolvePlace,
  reverseGeocode,
  searchPlaces,
  type LatLng,
  type PlaceSuggestion,
} from '@/lib/location';

type Props = {
  visible: boolean;
  onClose: () => void;
  // Fired with the chosen address + its real coordinates. The coordinate is
  // null only when the current-location path couldn't get a GPS fix.
  onSelect: (address: string, coord: LatLng | null) => void;
};

// Bolt-style "edit pickup" sheet: search for a real address (Google
// autocomplete, so every pick carries coordinates and the route/fare stay
// truthful) or fall back to the device's current location. Used when booking
// (order step) and while a request is still searching for a driver.
export function PickupEditSheet({ visible, onClose, onSelect }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlaceSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // Fresh sheet every open.
  useEffect(() => {
    if (visible) {
      setQuery('');
      setResults([]);
      setSearching(false);
      setLocating(false);
    }
  }, [visible]);

  // Debounced autocomplete, same pattern as the destination search screen.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 3) {
      setResults([]);
      setSearching(false);
      abortRef.current?.abort();
      return;
    }
    setSearching(true);
    const handle = setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        setResults(await searchPlaces(q, controller.signal));
      } catch (e) {
        if ((e as Error)?.name !== 'AbortError') setResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(handle);
  }, [query]);

  const choose = async (place: PlaceSuggestion) => {
    // Autocomplete rows come back without coordinates — resolve before handing
    // the pick to the caller so the pin/route can actually move.
    const resolved =
      place.latitude === 0 && place.longitude === 0 ? await resolvePlace(place) : place;
    const coord =
      resolved.latitude !== 0 || resolved.longitude !== 0
        ? { latitude: resolved.latitude, longitude: resolved.longitude }
        : null;
    onSelect(resolved.address || resolved.name, coord);
    onClose();
  };

  const useCurrent = async () => {
    if (locating) return;
    setLocating(true);
    try {
      const coord = await getCurrentLocation();
      if (!coord) return;
      const addr = await reverseGeocode(coord);
      onSelect(addr ?? 'Current location', coord);
      onClose();
    } finally {
      setLocating(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.avoider}>
        <Pressable style={styles.backdrop} onPress={onClose}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <View style={styles.handle} />
            <Text style={styles.title}>Edit pickup</Text>

            <View style={styles.searchField}>
              <Ionicons name="search" size={18} color={Colors.primary} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search pickup address"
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

            <Pressable style={styles.currentRow} onPress={useCurrent} hitSlop={6}>
              {locating ? (
                <ActivityIndicator size="small" color={Colors.primary} />
              ) : (
                <Ionicons name="locate" size={18} color={Colors.primary} />
              )}
              <Text style={styles.currentText}>Use my current location</Text>
            </Pressable>

            <ScrollView
              style={styles.results}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              {searching ? (
                <View style={styles.searchingRow}>
                  <ActivityIndicator size="small" color={Colors.primary} />
                </View>
              ) : (
                results.map((place) => (
                  <Pressable
                    key={place.id}
                    onPress={() => choose(place)}
                    style={({ pressed }) => [styles.resultRow, pressed && styles.resultPressed]}>
                    <View style={styles.resultIcon}>
                      <Ionicons name={place.icon} size={16} color={Colors.darkGray} />
                    </View>
                    <View style={styles.resultText}>
                      <Text style={styles.resultName} numberOfLines={1}>
                        {place.name}
                      </Text>
                      <Text style={styles.resultAddress} numberOfLines={1}>
                        {place.address}
                      </Text>
                    </View>
                  </Pressable>
                ))
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  avoider: {
    flex: 1,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xl,
    gap: Spacing.md,
    maxHeight: '80%',
    minHeight: 320,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.inactiveDot,
    alignSelf: 'center',
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 20,
    color: Colors.black,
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
  currentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  currentText: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.primary,
  },
  results: {
    flexGrow: 0,
  },
  searchingRow: {
    paddingVertical: Spacing.lg,
    alignItems: 'center',
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.lightGray,
  },
  resultPressed: {
    opacity: 0.6,
  },
  resultIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.lightGray,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultText: {
    flex: 1,
    gap: 1,
  },
  resultName: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
  },
  resultAddress: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
  },
});
