// Track the device's live position (for the moving map marker). Returns null
// until permission is granted and a first fix arrives.
import * as Location from 'expo-location';
import { useEffect, useState } from 'react';

import type { LatLng } from './location';

export function useLiveLocation(): LatLng | null {
  const [coord, setCoord] = useState<LatLng | null>(null);

  useEffect(() => {
    let active = true;
    let sub: Location.LocationSubscription | null = null;

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted' || !active) return;

      try {
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        if (active) setCoord({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
      } catch {
        // ignore — the watcher below will still deliver updates
      }

      sub = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.Balanced, distanceInterval: 8, timeInterval: 4000 },
        (pos) => {
          if (active) setCoord({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        },
      );
    })();

    return () => {
      active = false;
      sub?.remove();
    };
  }, []);

  return coord;
}
