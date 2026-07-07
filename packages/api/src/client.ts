// URL polyfill must be imported before the Supabase client is created — React
// Native's URL implementation is incomplete and supabase-js depends on it.
import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

// These come from each app's `.env` (see .env.example). The EXPO_PUBLIC_ prefix
// is what makes Expo inline them into the bundle. The anon key is safe to ship:
// it only grants what Row-Level Security policies allow.
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase config. Add EXPO_PUBLIC_SUPABASE_URL and ' +
      'EXPO_PUBLIC_SUPABASE_ANON_KEY to this app’s .env file (see .env.example).'
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    // Persist the logged-in session on the device so users stay signed in.
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    // We're not handling auth via deep links / URLs in a native app.
    detectSessionInUrl: false,
    // PKCE is the secure flow for native OAuth (Google sign-in): the provider
    // redirects back with a one-time `code` we exchange for a session. Phone-OTP
    // flows are unaffected by this setting.
    flowType: 'pkce',
  },
});

// Build a UNIQUE realtime channel topic from a base name. The Supabase client
// keys channels by topic, so if two subscribers use the same topic at once (two
// screens mounted together, or a screen re-mounting before its old channel is
// torn down) the second `.on('postgres_changes', ...)` throws "cannot add
// callbacks after subscribe()". For postgres_changes the topic is just a label
// (the real filter lives in `.on(...)`), so appending a random suffix makes every
// subscription its own channel and removes the collision.
// NOTE: do NOT use this for presence/broadcast channels — those must SHARE a
// topic so the participants land in the same room.
export function uniqueTopic(base: string): string {
  return `${base}-${Math.random().toString(36).slice(2, 10)}`;
}

// The signed-in user's id from the LOCALLY-CACHED session. Unlike
// `auth.getUser()` (which makes a network round-trip to the auth server to
// re-validate the JWT on every call), `getSession()` reads from memory/storage,
// so it's the right choice for the common "whose data is this?" lookups that
// precede a query. RLS still enforces auth on the query itself, so an
// occasionally-stale session can never leak another user's rows. Returns null
// when signed out.
export async function getUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

// Supabase recommends only refreshing tokens while the app is foregrounded.
AppState.addEventListener('change', (state) => {
  if (state === 'active') {
    supabase.auth.startAutoRefresh();
  } else {
    supabase.auth.stopAutoRefresh();
  }
});
