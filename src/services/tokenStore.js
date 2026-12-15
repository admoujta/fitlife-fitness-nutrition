import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const refreshKey = 'fitlife.auth.refresh';

/** @type {string | null} */
let browserRefresh = null;

export const tokenStore = {
  async read() {
    if (Platform.OS === 'web') return browserRefresh;
    return SecureStore.getItemAsync(refreshKey);
  },
  /** @param {string} token */
  async write(token) {
    if (Platform.OS === 'web') {
      browserRefresh = token;
      return;
    }
    await SecureStore.setItemAsync(refreshKey, token, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  },
  async clear() {
    if (Platform.OS === 'web') {
      browserRefresh = null;
      return;
    }
    await SecureStore.deleteItemAsync(refreshKey);
  },
};
