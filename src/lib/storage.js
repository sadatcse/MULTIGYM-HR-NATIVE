import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// Key/value storage for the session. On phones this is SecureStore
// (Keychain / Android Keystore, encrypted). expo-secure-store has no web
// implementation, so the browser preview falls back to localStorage.
const isWeb = Platform.OS === 'web';

const web = {
  get: (k) => {
    try {
      return globalThis.localStorage?.getItem(k) ?? null;
    } catch {
      return null;
    }
  },
  set: (k, v) => {
    try {
      globalThis.localStorage?.setItem(k, v);
    } catch {
      // storage unavailable (private mode) — session lasts until reload
    }
  },
  del: (k) => {
    try {
      globalThis.localStorage?.removeItem(k);
    } catch {
      // ignore
    }
  },
};

export const storage = {
  getItem: async (key) => (isWeb ? web.get(key) : SecureStore.getItemAsync(key)),
  setItem: async (key, value) => (isWeb ? web.set(key, value) : SecureStore.setItemAsync(key, value)),
  removeItem: async (key) => (isWeb ? web.del(key) : SecureStore.deleteItemAsync(key)),
};
