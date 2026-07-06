import { useEffect, useState } from 'react';
import { Marker } from 'react-native-maps';

type Coord = { latitude: number; longitude: number };

type Props = {
  coordinate: Coord;
  anchor?: { x: number; y: number };
  // Optional tap handler (e.g. the "Tap to edit" pickup pin opens the editor).
  onPress?: () => void;
  children: React.ReactNode;
};

// A non-animated custom marker (a pickup/drop-off dot, etc.) that renders
// reliably on Android. Android draws a custom marker by snapshotting its child
// view into a bitmap; if tracksViewChanges is left at its default the snapshot
// can be taken before the child view has composed, leaving an INVISIBLE marker.
// We keep tracking on for a short window after mount (re-armed whenever the
// marker moves) so the view is captured, then switch it off so the marker stops
// re-rendering every frame.
export function StaticMarker({ coordinate, anchor = { x: 0.5, y: 0.5 }, onPress, children }: Props) {
  const [tracks, setTracks] = useState(true);
  useEffect(() => {
    setTracks(true);
    const t = setTimeout(() => setTracks(false), 800);
    return () => clearTimeout(t);
  }, [coordinate.latitude, coordinate.longitude]);

  return (
    <Marker coordinate={coordinate} anchor={anchor} tracksViewChanges={tracks} onPress={onPress}>
      {children}
    </Marker>
  );
}
