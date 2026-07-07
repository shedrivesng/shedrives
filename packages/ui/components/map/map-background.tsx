import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import MapView, { type Region } from 'react-native-maps';

import { Colors, Fonts, Spacing } from '../../constants/theme';
import { MAP_PROVIDER } from './map-provider';

export const PORT_HARCOURT_REGION: Region = {
  latitude: 4.8156,
  longitude: 7.0498,
  latitudeDelta: 0.025,
  longitudeDelta: 0.025,
};

type Coord = { latitude: number; longitude: number };

// How tight the camera zooms when we snap to the user (≈ street level) so they
// can see the places right around them on mount.
const FOCUS_DELTA = 0.008;

export type MapBackgroundHandle = {
  // Smoothly re-centre and zoom in on the user's live position.
  recenter: () => void;
};

type Props = {
  region?: Region;
  // The user's live position. By default the map centres on it *once* when the
  // first fix arrives, then leaves the camera alone so the user can pan and zoom
  // out freely (e.g. to see how far they've travelled). Call `recenter()` via
  // the ref to snap back on demand.
  centerOn?: Coord | null;
  // When true, the camera keeps following `centerOn` on every update (used on
  // the active-ride screen, where the car pin is fixed to the map centre).
  follow?: boolean;
  children?: React.ReactNode;
};

export const MapBackground = forwardRef<MapBackgroundHandle, Props>(function MapBackground(
  { region, centerOn, follow = false, children },
  ref
) {
  const mapRef = useRef<MapView>(null);
  // Latest live coord, read by recenter() without re-creating the handler.
  const centerRef = useRef<Coord | null>(centerOn ?? null);
  centerRef.current = centerOn ?? null;
  // Whether we've already done the one-time auto-centre on first fix.
  const didAutoCenter = useRef(false);

  const recenter = useCallback(() => {
    const c = centerRef.current;
    if (!c) return;
    mapRef.current?.animateToRegion(
      { ...c, latitudeDelta: FOCUS_DELTA, longitudeDelta: FOCUS_DELTA },
      600
    );
  }, []);

  useImperativeHandle(ref, () => ({ recenter }), [recenter]);

  // In `follow` mode, track every update. Otherwise auto-centre exactly once,
  // when the first fix lands, then leave the camera to the user.
  useEffect(() => {
    if (!centerOn) return;
    if (!follow && didAutoCenter.current) return;
    didAutoCenter.current = true;
    mapRef.current?.animateToRegion(
      { ...centerOn, latitudeDelta: FOCUS_DELTA, longitudeDelta: FOCUS_DELTA },
      follow ? 500 : 700
    );
  }, [centerOn?.latitude, centerOn?.longitude, follow]);

  // Open the map where the user actually is: until the first GPS fix (or an
  // explicit region) arrives, show a quiet loader instead of a map of the
  // wrong place — previously everyone briefly saw the Port Harcourt fallback.
  const initialRegion =
    region ??
    (centerOn
      ? { ...centerOn, latitudeDelta: FOCUS_DELTA, longitudeDelta: FOCUS_DELTA }
      : null);

  if (!initialRegion) {
    return (
      <View style={[StyleSheet.absoluteFillObject, styles.loading]}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading maps…</Text>
      </View>
    );
  }

  return (
    <MapView
      ref={mapRef}
      provider={MAP_PROVIDER}
      style={StyleSheet.absoluteFillObject}
      initialRegion={initialRegion}>
      {children}
    </MapView>
  );
});

const styles = StyleSheet.create({
  loading: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.white,
  },
  loadingText: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.mutedText,
  },
});
