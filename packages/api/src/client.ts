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

// Supabase recommends only refreshing tokens while the app is foregrounded.
AppState.addEventListener('change', (state) => {
  if (state === 'active') {
    supabase.auth.startAutoRefresh();
  } else {
    supabase.auth.stopAutoRefresh();
  }
});
