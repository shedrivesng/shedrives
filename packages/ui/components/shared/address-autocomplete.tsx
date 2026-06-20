import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type TextInputProps,
} from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '../../constants/theme';
import {
  isPlaceSearchConfigured,
  searchPlaces,
  type PlaceSuggestion,
} from '../../lib/place-search';
import { TextField } from '../auth/text-field';

type Props = Omit<TextInputProps, 'onChangeText'> & {
  label?: string;
  required?: boolean;
  value: string;
  onChangeText: (text: string) => void;
  // Fired when the user taps a suggestion — gives the caller the resolved place
  // (real address line + coordinates) so it isn't just free text.
  onSelect?: (place: PlaceSuggestion) => void;
};

// How long to wait after the last keystroke before hitting the provider, so we
// don't fire a request per character.
const DEBOUNCE_MS = 280;

/**
 * A home-address field that turns typed text into a real, verified place. As the
 * user types, a dropdown of matching Nigerian addresses appears beneath it
 * (LocationIQ today — see lib/place-search.ts). Tapping one fills the field with
 * the canonical address so the user can't save a random/unmatched string.
 *
 * Falls back to a plain text input when no provider key is configured, so the
 * form still works (the dropdown just never appears).
 */
export function AddressAutocomplete({
  value,
  onChangeText,
  onSelect,
  onFocus,
  onBlur,
  ...rest
}: Props) {
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fieldHeight, setFieldHeight] = useState(0);

  const abortRef = useRef<AbortController | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Clean up any in-flight work on unmount.
  useEffect(
    () => () => {
      abortRef.current?.abort();
      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (blurTimer.current) clearTimeout(blurTimer.current);
    },
    [],
  );

  const runSearch = async (text: string) => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const results = await searchPlaces(text, ctrl.signal);
      if (ctrl.signal.aborted) return;
      setSuggestions(results);
      setOpen(results.length > 0);
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      setSuggestions([]);
      setOpen(false);
    } finally {
      if (!ctrl.signal.aborted) setLoading(false);
    }
  };

  const handleChange = (text: string) => {
    onChangeText(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    abortRef.current?.abort();

    if (text.trim().length < 3 || !isPlaceSearchConfigured()) {
      setSuggestions([]);
      setOpen(false);
      setLoading(false);
      return;
    }
    setLoading(true);
    debounceRef.current = setTimeout(() => runSearch(text), DEBOUNCE_MS);
  };

  const pick = (place: PlaceSuggestion) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (blurTimer.current) clearTimeout(blurTimer.current);
    abortRef.current?.abort();
    onChangeText(place.address);
    onSelect?.(place);
    setSuggestions([]);
    setOpen(false);
    setLoading(false);
  };

  return (
    <View
      style={styles.anchor}
      onLayout={(e: LayoutChangeEvent) => setFieldHeight(e.nativeEvent.layout.height)}>
      <TextField
        value={value}
        onChangeText={handleChange}
        onFocus={(e) => {
          if (blurTimer.current) clearTimeout(blurTimer.current);
          if (suggestions.length > 0) setOpen(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          // Delay so a tap on a suggestion row registers before we hide it
          // (the tap blurs the input first on both platforms).
          blurTimer.current = setTimeout(() => setOpen(false), 150);
          onBlur?.(e);
        }}
        {...rest}
      />

      {open && (loading || suggestions.length > 0) ? (
        <View style={[styles.dropdown, { top: fieldHeight + 4 }]}>
          {loading && suggestions.length === 0 ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color={Colors.primary} />
              <Text style={styles.loadingText}>Searching addresses…</Text>
            </View>
          ) : (
            suggestions.map((s, i) => (
              <Pressable
                key={s.id}
                onPress={() => pick(s)}
                style={({ pressed }) => [
                  styles.row,
                  i > 0 && styles.rowBorder,
                  pressed && styles.rowPressed,
                ]}>
                <View style={styles.rowIcon}>
                  <Ionicons name={s.icon} size={18} color={Colors.primary} />
                </View>
                <View style={styles.rowText}>
                  <Text style={styles.rowName} numberOfLines={1}>
                    {s.name}
                  </Text>
                  <Text style={styles.rowAddress} numberOfLines={1}>
                    {s.address}
                  </Text>
                </View>
              </Pressable>
            ))
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // Anchors the absolutely-positioned dropdown and lifts the whole field above
  // following form fields so the list overlays them instead of being clipped.
  anchor: {
    position: 'relative',
    zIndex: 20,
  },
  dropdown: {
    position: 'absolute',
    left: 0,
    right: 0,
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    overflow: 'hidden',
    // Float above neighbouring fields on Android too.
    elevation: 8,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    zIndex: 30,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
  },
  loadingText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: Colors.inputBorder,
  },
  rowPressed: {
    backgroundColor: Colors.pillBackground,
  },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: Radius.sm,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowName: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
  },
  rowAddress: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
  },
});
