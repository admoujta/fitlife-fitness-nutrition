import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const refreshKey = 'fitlife.auth.refresh';
const protectedKey = 'fitlife.auth.biometric';
const protectedOptions = {
  keychainService: 'fitlife.biometric.v4',
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  requireAuthentication: true,
  authenticationPrompt: 'FitLife',
};
const flag = 'fitlife.auth.lock';
const local = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

/** @type {string | null} */
let browserRefresh = null;

export async function lockEnabled() {
  return Platform.OS !== 'web' && (await SecureStore.getItemAsync(flag)) === '1';
}

export const tokenStore = {
  async read() {
    if (Platform.OS === 'web') return browserRefresh;
    if (!(await lockEnabled())) return SecureStore.getItemAsync(refreshKey);
    // Missing or invalidated biometric key must never fall back to a weaker slot.
    const token = await SecureStore.getItemAsync(protectedKey, protectedOptions);
    if (!token) throw new Error('Session locked');
    return token;
  },
  /** @param {string} token */
  async write(token) {
    if (Platform.OS === 'web') {
      browserRefresh = token;
      return;
    }
    await tokenStore.protect(token, false);
  },
  /** @param {string} token @param {boolean} enabled */
  async protect(token, enabled) {
    if (enabled) {
      await SecureStore.setItemAsync(protectedKey, token, protectedOptions);
      await SecureStore.deleteItemAsync(refreshKey);
      await SecureStore.setItemAsync(flag, '1', local);
    } else {
      await SecureStore.deleteItemAsync(protectedKey, protectedOptions);
      await SecureStore.deleteItemAsync(flag);
      await SecureStore.setItemAsync(refreshKey, token, local);
    }
  },
  async clear() {
    if (Platform.OS === 'web') {
      browserRefresh = null;
      return;
    }
    await SecureStore.deleteItemAsync(refreshKey);
    await SecureStore.deleteItemAsync(protectedKey, protectedOptions);
    await SecureStore.deleteItemAsync(flag);
  },
};
