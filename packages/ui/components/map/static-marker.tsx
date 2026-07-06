import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Marker } from 'react-native-maps';

type Coord = { latitude: number; longitude: number };

type Props = {
  coordinate: Coord;
  anchor?: { x: number; y: number };
  // Optional tap handler (e.g. the "Tap to edit" pickup pin opens the editor).
  onPress?: () => void;
  // Change this whenever the marker's CONTENT changes (label text, ETA value…)
  // so Android re-snapshots the view — a frozen marker never redraws otherwise.
  redrawKey?: string | number;
  children: React.ReactNode;
};

// A non-animated custom marker (a pickup/drop-off pin, etc.) that renders
// reliably on Android. Android draws a custom marker by snapshotting its child
// view into a bitmap; with tracksViewChanges at its default the snapshot can be
// taken before the child has composed, leaving a missing or half-drawn marker.
// We keep tracking on until the child reports layout (plus a short buffer for
// the paint to land — slow devices and debug builds need it), then freeze so
// the marker stops re-rendering every frame. Tracking re-arms when the marker
// moves, the content lays out differently, or redrawKey changes.
export function StaticMarker({
  coordinate,
  anchor = { x: 0.5, y: 0.5 },
  onPress,
  redrawKey,
  children,
}: Props) {
  const [tracks, setTracks] = useState(true);
  const freezeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const freezeAfter = useCallback((ms: number) => {
    if (freezeTimer.current) clearTimeout(freezeTimer.current);
    freezeTimer.current = setTimeout(() => setTracks(false), ms);
  }, []);

  useEffect(() => {
    setTracks(true);
    // Fallback so the marker still freezes even if onLayout never re-fires
    // (e.g. the content change didn't alter the layout).
    freezeAfter(1600);
    return () => {
      if (freezeTimer.current) clearTimeout(freezeTimer.current);
    };
  }, [coordinate.latitude, coordinate.longitude, redrawKey, freezeAfter]);

  return (
    <Marker coordinate={coordinate} anchor={anchor} tracksViewChanges={tracks} onPress={onPress}>
      <View
        collapsable={false}
        onLayout={() => {
          setTracks(true);
          freezeAfter(350);
        }}>
        {children}
      </View>
    </Marker>
  );
}
