// Device location for the driver app (pickup proximity, "enable location" tip).
import * as Location from 'expo-location';

export type LatLng = { latitude: number; longitude: number };

/** Whether foreground location is already granted — checked WITHOUT prompting. */
export async function hasLocationPermission(): Promise<boolean> {
  const { status } = await Location.getForegroundPermissionsAsync();
  return status === 'granted';
}

/**
 * Prompt for permission and return the current position, or null if declined /
 * unavailable. Caller decides what to do with null.
 */
export async function getCurrentLocation(): Promise<LatLng | null> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') return null;
  try {
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    return { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
  } catch {
    return null;
  }
}
