// Live vehicle speed (km/h) for the fare meter's traffic detection.
//
// expo-location reports `coords.speed` in m/s, but it's null/-1 on a stationary
// device or simulator. We expose it as km/h when valid, otherwise null so the
// caller can fall back to a simulated speed. The reading is read via a ref-free
// state so the meter can sample the latest value each second.
import * as Location from 'expo-location';
import { useEffect, useRef } from 'react';

/**
 * Subscribes to GPS speed and returns a getter for the latest valid reading in
 * km/h (or null when the device hasn't reported a usable speed). A getter — not
 * state — so reading it inside the meter's interval never re-subscribes.
 */
export function useGpsSpeedKmh(): () => number | null {
  const kmhRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    let sub: Location.LocationSubscription | null = null;

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted' || !active) return;
      sub = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 0 },
        (pos) => {
          if (!active) return;
          const s = pos.coords.speed; // m/s; null or negative when unknown
          kmhRef.current = s != null && s >= 0 ? s * 3.6 : null;
        },
      );
    })();

    return () => {
      active = false;
      sub?.remove();
    };
  }, []);

  return () => kmhRef.current;
}
