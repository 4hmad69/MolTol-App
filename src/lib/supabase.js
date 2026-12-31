import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() || '';
const supabasePublishableKey =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() || '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabasePublishableKey &&
    /^https?:\/\//i.test(supabaseUrl)
);

export function getSupabaseConfigError() {
  if (!supabaseUrl) {
    return 'Missing EXPO_PUBLIC_SUPABASE_URL in environment configuration.';
  }
  if (!/^https?:\/\//i.test(supabaseUrl)) {
    return 'EXPO_PUBLIC_SUPABASE_URL must be a valid http(s) URL.';
  }
  if (!supabasePublishableKey) {
    return 'Missing EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in environment configuration.';
  }
  if (supabasePublishableKey.startsWith('sb_secret_')) {
    return 'Secret keys must never be used in the mobile app. Use EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY instead.';
  }
  return null;
}

const storage =
  Platform.OS === 'web' && typeof window === 'undefined'
    ? undefined
    : AsyncStorage;

const configError = getSupabaseConfigError();

export const supabase =
  !configError && supabaseUrl && supabasePublishableKey
    ? createClient(supabaseUrl, supabasePublishableKey, {
        auth: {
          storage,
          autoRefreshToken: true,
          persistSession: Boolean(storage),
          detectSessionInUrl: false,
        },
      })
    : null;

if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}

export function requireSupabaseClient() {
  if (!supabase) {
    throw new Error(
      configError || 'Supabase client is not configured. Check your .env file.'
    );
  }
  return supabase;
}
