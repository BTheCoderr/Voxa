import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SupportedStorage } from '@supabase/auth-js';
import { Platform } from 'react-native';

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

/**
 * Supabase session storage that no-ops during Expo web static SSR (Node has no `window`).
 * Native iOS/Android still use AsyncStorage; web uses localStorage in the browser.
 */
export function createSupabaseAuthStorage(): SupportedStorage {
  if (Platform.OS === 'web') {
    return {
      getItem: async (key: string) => {
        if (!isBrowser()) return null;
        try {
          return window.localStorage.getItem(key);
        } catch {
          return null;
        }
      },
      setItem: async (key: string, value: string) => {
        if (!isBrowser()) return;
        try {
          window.localStorage.setItem(key, value);
        } catch {
          /* quota / private mode */
        }
      },
      removeItem: async (key: string) => {
        if (!isBrowser()) return;
        try {
          window.localStorage.removeItem(key);
        } catch {
          /* noop */
        }
      },
    };
  }

  return {
    getItem: async (key: string) => {
      if (typeof window === 'undefined') return null;
      return AsyncStorage.getItem(key);
    },
    setItem: async (key: string, value: string) => {
      if (typeof window === 'undefined') return;
      await AsyncStorage.setItem(key, value);
    },
    removeItem: async (key: string) => {
      if (typeof window === 'undefined') return;
      await AsyncStorage.removeItem(key);
    },
  };
}