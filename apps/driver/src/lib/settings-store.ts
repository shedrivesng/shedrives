// Local persistence for the Settings screen toggles. These are device/app
// preferences (notifications, sounds), so they live on-device via AsyncStorage
// rather than in Supabase. Best-effort: a read or write failure falls back to
// in-memory defaults rather than throwing.
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'driver:settings:v1';

export type StoredSettings = {
  toggles: Record<string, boolean>;
  // Language / i18n is deferred; optional so old snapshots that stored a
  // language still parse.
  language?: string;
};

/** Read persisted settings, or null if none are stored yet (first run). */
export async function loadSettings(): Promise<StoredSettings | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as StoredSettings) : null;
  } catch {
    return null;
  }
}

/**
 * Whether the "App sounds" toggle is on. Read before playing the ride-request
 * chime; defaults to true (sounds on) when nothing is stored yet.
 */
export async function isSoundEnabled(): Promise<boolean> {
  const stored = await loadSettings();
  return stored?.toggles?.sounds ?? true;
}

/** Persist the full settings snapshot. */
export async function saveSettings(value: StoredSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(value));
  } catch {
    // Preferences aren't critical — drop silently if storage is unavailable.
  }
}
