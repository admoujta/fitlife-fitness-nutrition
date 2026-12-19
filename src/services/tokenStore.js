
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const refreshKey = 'fitlife.auth.refresh';

export const tokenStore = {
  async read() {
    if (Platform.OS === 'web') {
      return window.localStorage.getItem(refreshKey);
    }

    return SecureStore.getItemAsync(refreshKey);
  },
 /**
   * @param {string} token
   */
  async write(token) {
    if (Platform.OS === 'web') {
      window.localStorage.setItem(refreshKey, token);
      return;
    }

    await SecureStore.setItemAsync(refreshKey, token, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  },

  async clear() {
    if (Platform.OS === 'web') {
      window.localStorage.removeItem(refreshKey);
      return;
    }

    await SecureStore.deleteItemAsync(refreshKey);
  },
};
