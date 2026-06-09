// Device-local app preferences, persisted in AsyncStorage. These are per-device
// by design (biometric + sounds only make sense on this phone), so they don't
// live in Supabase. Push/SMS prefs will additionally be synced to the backend
// when real delivery is built (Phase 4).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

export type SettingId = 'push' | 'sms' | 'biometric' | 'sounds';

export const SETTING_DEFAULTS: Record<SettingId, boolean> = {
  push: true,
  sms: true,
  biometric: false,
  sounds: true,
};

const storageKey = (id: SettingId) => `settings:${id}`;

export async function getSetting(id: SettingId): Promise<boolean> {
  const raw = await AsyncStorage.getItem(storageKey(id));
  return raw === null ? SETTING_DEFAULTS[id] : raw === 'true';
}

export async function setSetting(id: SettingId, value: boolean): Promise<void> {
  await AsyncStorage.setItem(storageKey(id), value ? 'true' : 'false');
}

/** Loads all settings on mount and persists each change. */
export function useSettings() {
  const [values, setValues] = useState<Record<SettingId, boolean>>(SETTING_DEFAULTS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const ids = Object.keys(SETTING_DEFAULTS) as SettingId[];
      const entries = await Promise.all(ids.map(async (id) => [id, await getSetting(id)] as const));
      if (active) {
        setValues(Object.fromEntries(entries) as Record<SettingId, boolean>);
        setReady(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const update = useCallback((id: SettingId, value: boolean) => {
    setValues((prev) => ({ ...prev, [id]: value }));
    void setSetting(id, value);
  }, []);

  return { values, ready, update };
}
