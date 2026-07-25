import { useEffect, useMemo, useState } from 'react';
import { Image, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';
import { Marker } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';

import { Colors, Fonts, Radius } from '../../constants/theme';
import { isValidCoord } from '../../lib/map-geo';

type Coord = { latitude: number; longitude: number };

// Our birdseye car asset is drawn lying on its side, nose pointing RIGHT (east =
// 90°). To make it face an actual compass heading we rotate by (heading - 90).
// If the car ever looks like it's driving backwards, flip this to +90.
const NOSE_OFFSET_DEG = -90;

type Props = {
  coordinate: Coord;
  // The vehicle image (each app passes its own birdseye asset).
  source: ImageSourcePropType;
  // Marker WIDTH in points. The height is derived from the image's real aspect
  // ratio (see below) so the car keeps its proportions.
  size?: number;
  // Compass bearing (degrees) the car is travelling, so a top-down car points
  // the way it's actually going instead of always facing north. Requires `flat`
  // (set below) so the rotation is applied in map space, not screen space.
  heading?: number;
  // Optional pill that floats ABOVE the car (e.g. "In ride"). It's rendered as a
  // SEPARATE, upright marker — never `flat`/rotated — so the text stays level
  // while the car turns, and it sits clear of the car so nothing overlaps it.
  label?: string;
};

// A map marker that renders a top-down vehicle image (the birdseye car) instead
// of a dot. tracksViewChanges stays on for a short window after mount so the
// image is captured into the marker bitmap, then turns off so the marker stops
// re-rendering each frame — the documented performance practice for image markers.
export function VehicleMarker({ coordinate, source, size = 56, heading, label }: Props) {
  // Android draws a custom marker by snapshotting its child view into a bitmap.
  // We keep tracksViewChanges ON until the image has composited, then turn it
  // OFF (a permanently-tracking marker re-snapshots every frame — real jank).
  //
  // Crucially we do NOT flip it off on the Image's `onLoad`: for a bundled asset
  // that fires almost immediately, often BEFORE the native marker view exists,
  // so the snapshot captures a blank frame and the car never appears (the
  // "invisible car" bug on Android). A fixed post-mount window guarantees the
  // composed image is captured; the car's rotation keeps updating afterwards
  // because `rotation` is a native marker prop, not a view redraw.
  const [tracks, setTracks] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setTracks(false), 1000);
    return () => clearTimeout(t);
  }, []);

  // The floating label captures the same way (static text, so one window is
  // enough — it then follows the car via the native `coordinate` prop).
  const [labelTracks, setLabelTracks] = useState(true);
  useEffect(() => {
    if (!label) return;
    const t = setTimeout(() => setLabelTracks(false), 1000);
    return () => clearTimeout(t);
  }, [label]);

  // Size the marker to the asset's true aspect ratio. The birdseye car is
  // landscape (256x171), so forcing it into a SQUARE box with
  // resizeMode="contain" makes Android clip the image when it snapshots the
  // marker to a bitmap (the letterboxing is ignored, so the car looks cropped).
  // Matching the box to the image's ratio means the marker bounds == the image.
  const { width, height } = useMemo(() => {
    const meta = Image.resolveAssetSource(source);
    const ratio = meta && meta.width && meta.height ? meta.height / meta.width : 1;
    return { width: size, height: Math.round(size * ratio) };
  }, [source, size]);

  // Never hand a NaN/(0,0) coordinate to the native marker — it crashes the map.
  // (After the hooks above so hook order stays stable across renders.)
  if (!isValidCoord(coordinate)) return null;

  const rotation = ((heading ?? 0) + NOSE_OFFSET_DEG + 360) % 360;

  return (
    <>
      <Marker
        coordinate={coordinate}
        anchor={{ x: 0.5, y: 0.5 }}
        flat
        rotation={rotation}
        tracksViewChanges={tracks}>
        {/* Navigation arrow icon */}
        <Ionicons 
          name="navigate" 
          size={size} 
          color={Colors.primary} 
        />
      </Marker>
      {label ? (
        // Anchored bottom-centre at the coordinate; a transparent spacer under the
        // pill lifts it clear of the car (whose largest on-screen radius is
        // size/2 in any rotation) with an 8pt gap, so the two never touch.
        <Marker
          coordinate={coordinate}
          anchor={{ x: 0.5, y: 1 }}
          tracksViewChanges={labelTracks}
          zIndex={2}>
          <View style={styles.labelWrap}>
            <View style={styles.labelPill}>
              <Text style={styles.labelText}>{label}</Text>
            </View>
            <View style={{ height: size / 2 + 8 }} />
          </View>
        </Marker>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  labelWrap: {
    alignItems: 'center',
  },
  labelPill: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 5,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  labelText: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: Colors.white,
  },
});