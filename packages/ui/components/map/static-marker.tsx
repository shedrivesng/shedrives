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

// Android draws a custom marker by SNAPSHOTTING its child view into a bitmap
// (iOS renders the live view, which is why iPhones never show broken pins).
// If that snapshot lands while the child is only partly painted — slow phone,
// JS thread busy right after navigation — the marker shows a half-drawn
// picture, and freezing tracksViewChanges keeps the broken picture forever.
//
// So we never trust a single capture: after the initial one we RE-TAKE the
// snapshot a few more times at increasing delays. A bad early capture is
// silently replaced by a later, fully-painted one; on fast phones the retakes
// are no-ops that each cost one off-screen draw. Between passes the marker is
// frozen, so the map never pays the every-frame re-render tax.
const RETAKE_DELAYS_MS = [1200, 3000, 6000];
// How long each retake leaves tracking on — enough for the native side to
// grab a fresh capture of the (long since settled) view.
const RETAKE_WINDOW_MS = 250;

export function StaticMarker({
  coordinate,
  anchor = { x: 0.5, y: 0.5 },
  onPress,
  redrawKey,
  children,
}: Props) {
  const [tracks, setTracks] = useState(true);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  // Turn tracking on now and back off after `windowMs`. Every "on" registers
  // its own "off", so tracking can never be left running permanently.
  const capture = useCallback((windowMs: number) => {
    setTracks(true);
    timers.current.push(setTimeout(() => setTracks(false), windowMs));
  }, []);

  // (Re)start the full capture schedule whenever the marker mounts, moves, or
  // its content changes: one generous initial window, then the retake passes.
  useEffect(() => {
    clearTimers();
    capture(400);
    RETAKE_DELAYS_MS.forEach((delay) => {
      timers.current.push(setTimeout(() => capture(RETAKE_WINDOW_MS), delay));
    });
    return clearTimers;
  }, [coordinate.latitude, coordinate.longitude, redrawKey, capture, clearTimers]);

  return (
    <Marker coordinate={coordinate} anchor={anchor} tracksViewChanges={tracks} onPress={onPress}>
      <View
        collapsable={false}
        // A size change means the content just re-laid-out (e.g. text settled
        // wider) — grab a fresh capture right away rather than waiting for the
        // next scheduled retake.
        onLayout={() => capture(400)}>
        {children}
      </View>
    </Marker>
  );
}
