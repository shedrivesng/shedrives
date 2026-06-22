// Publish the driver's live position onto the active ride so the rider can watch
// the car approach the pickup (and see a real distance/ETA). Mounted on the
// screens where the driver sits during an active ride (chat → heading to pickup,
// active-ride → trip). Best-effort: it stops as soon as `enabled` is false.
import { updateDriverLocation } from '@shedrives/api';
import * as Location from 'expo-location';
import { useEffect, useRef } from 'react';

const PUBLISH_MS = 6000; // how often we push the latest fix to the ride row

export function useDriverLocationPublisher(rideId: string | undefined, enabled: boolean) {
  // Latest fix, written to the ride row on the publish interval.
  const latest = useRef<{ latitude: number; longitude: number } | null>(null);

  useEffect(() => {
    if (!rideId || !enabled) return;
    let active = true;
    let sub: Location.LocationSubscription | null = null;

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted' || !active) return;

      try {
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
        latest.current = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
        // Push an immediate first fix so the rider sees the car straight away.
        updateDriverLocation(rideId, latest.current).catch(() => {});
      } catch {
        // the watcher below will still deliver updates
      }

      sub = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, distanceInterval: 15, timeInterval: 4000 },
        (pos) => {
          latest.current = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
        },
      );
    })();

    const interval = setInterval(() => {
      if (latest.current) updateDriverLocation(rideId, latest.current).catch(() => {});
    }, PUBLISH_MS);

    return () => {
      active = false;
      clearInterval(interval);
      sub?.remove();
    };
  }, [rideId, enabled]);
}
