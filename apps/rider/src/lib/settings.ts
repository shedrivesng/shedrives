// Device-local app preferences, persisted in AsyncStorage for instant render.
// 'email' mirrors profiles.email_updates in Supabase (the server-side truth
// that email delivery checks); the Settings screen syncs it both ways. 'push'
// stays local until push notifications are built.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

export type SettingId = 'push' | 'email';

export const SETTING_DEFAULTS: Record<SettingId, boolean> = {
  push: true,
  email: true,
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
