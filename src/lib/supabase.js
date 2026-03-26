import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'YOUR_SUPABASE_URL';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'YOUR_SUPABASE_ANON_KEY';

// On web, use localStorage as a reliable fallback; on native, use AsyncStorage
const storage = Platform.OS === 'web'
  ? {
    getItem: (key) => {
      try { return Promise.resolve(globalThis.localStorage?.getItem(key) ?? null); }
      catch { return Promise.resolve(null); }
    },
    setItem: (key, value) => {
      try { globalThis.localStorage?.setItem(key, value); }
      catch { }
      return Promise.resolve();
    },
    removeItem: (key) => {
      try { globalThis.localStorage?.removeItem(key); }
      catch { }
      return Promise.resolve();
    },
  }
  : AsyncStorage;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage,
    autoRefreshToken: true,
    persistSession: true,
    // On web, detect session tokens in the URL (needed for email confirmation redirects)
    detectSessionInUrl: Platform.OS === 'web',
    // Workaround for Navigator LockManager timeout issues
    // This allows the client to proceed if locks are not supported or timing out
    ...(Platform.OS === 'web' && {
      lockManager: {
        acquire: async (name, callback) => {
          try {
            // Check if navigator.locks is functional and try to acquire with a short timeout
            if (typeof navigator !== 'undefined' && navigator.locks && navigator.locks.acquire) {
              const controller = new AbortController();
              const timeout = setTimeout(() => controller.abort(), 2000); // 2s timeout for lock
              try {
                return await navigator.locks.acquire(name, { signal: controller.signal }, callback);
              } finally {
                clearTimeout(timeout);
              }
            }
          } catch (e) {
            console.warn('Supabase LockManager error, falling back:', e);
          }
          // Fallback: just run the callback without a lock if acquisition fails or is not supported
          return await callback();
        }
      }
    })
  },
});
