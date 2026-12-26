import test, { mock } from 'node:test';
import assert from 'node:assert/strict';

let expoGo = false;
let types = [2];
mock.module('expo', { exports: { isRunningInExpoGo: () => expoGo } });
const stored = new Map();
let enrolled = false;
let allowed = false;
const platform = { OS: 'ios' };
mock.module('react-native', { exports: { Platform: platform } });
mock.module('expo-secure-store', { exports: {
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 1,
  canUseBiometricAuthentication: () => enrolled,
  async getItemAsync(key, opts) {
    const entry = stored.get(key);
    if (entry?.protected) {
      assert.equal(opts?.requireAuthentication, true);
      if (!allowed) return null;
    }
    return entry?.value ?? null;
  },
  async setItemAsync(key, value, opts) {
    assert.equal(opts.keychainAccessible, 1);
    stored.set(key, {value, protected: !!opts.requireAuthentication});
  },
  async deleteItemAsync(key) { stored.delete(key); },
}});
mock.module('expo-local-authentication', { exports: {
  AuthenticationType: { FACIAL_RECOGNITION: 2, FINGERPRINT: 1, IRIS: 3 },
  async supportedAuthenticationTypesAsync() { return types; },
  async hasHardwareAsync() { return true; },
  async isEnrolledAsync() { return enrolled; },
  async authenticateAsync(opts) {
    assert.ok(opts.disableDeviceFallback);
    assert.equal(opts.biometricsSecurityLevel, 'strong');
    return {success: allowed};
  },
}});
const { challenge, inspectBiometrics, expired, idleLimit } = await import('../src/context/biometrics.js');
const { tokenStore, lockEnabled } = await import('../src/services/tokenStore.js');

const verify = async () => !(await challenge());
test('Face ID, Touch ID, Expo Go and multiple Android methods', async () => {
  enrolled = true;
  expoGo = true;
  assert.match((await inspectBiometrics()).issue, /FitLife Dev/);
  expoGo = false;
  assert.deepEqual((await inspectBiometrics()).methods, ['Face ID']);
  types = [1];
  assert.deepEqual((await inspectBiometrics()).methods, ['Touch ID']);
  platform.OS = 'android';
  types = [1,2,3];
  assert.equal((await inspectBiometrics()).methods.length, 3);
  allowed = false;
  assert.equal(await challenge(true), '');
  assert.ok(await challenge(false));
  platform.OS = 'ios';
  types = [2];
});
test('no enrollment, cancellation, success and inactivity at exactly five minutes', async () => {
  enrolled = false;
  assert.equal(await verify(), false);
  enrolled = true;
  allowed = false;
  assert.equal(await verify(), false);
  allowed = true;
  assert.equal(await verify(), true);
  assert.equal(idleLimit, 300000);
  assert.equal(expired(1, 300000), false);
  assert.equal(expired(1, 300001), true);
  assert.equal(expired(100, 90), true);
});

test('protected refresh cannot be restored after denial or key invalidation, logout clears both slots', async () => {
  await tokenStore.write('first');
  await tokenStore.protect('first', true);
  assert.equal(await lockEnabled(), true);
  assert.ok(![...stored.values()].some(item => item.value === 'first' && !item.protected));
  allowed = false;
  await assert.rejects(tokenStore.read(), /locked/);
  allowed = true;
  assert.equal(await tokenStore.read(), 'first');
  await tokenStore.protect('first', false);
  assert.equal(await lockEnabled(), false);
  assert.equal(await tokenStore.read(), 'first');
  await tokenStore.protect('first', true);
  await tokenStore.clear();
  assert.equal(stored.size, 0);
  assert.equal(await tokenStore.read(), null);
});

test('web session remains in memory only', async () => {
  platform.OS = 'web';
  await tokenStore.write('web');
  assert.equal(await verify(), false);
  assert.equal(await tokenStore.read(), 'web');
  assert.equal(stored.size, 0);
  await tokenStore.clear();
});

test('cold start prompts only through SecureStore, denial is retryable and sign-in resets the lock', async () => {
  platform.OS = 'ios';
  const { createApiClient } = await import('../src/services/apiClient.js');
  const config = {
    baseURL: 'https://example.org/api/',
    tokenStore,
    adapter: async (config) => ({
      data: { access: 'access2', refresh: 'refresh2' }, config, status: 200, headers: {},
    }),
  };
  const credentials = { username: 'qa', password: 'test' };
  const first = createApiClient(config);
  await first.login(credentials);
  await first.setProtection(true);
  assert.equal(await lockEnabled(), true);
  const cold = createApiClient(config);
  allowed = false;
  await assert.rejects(cold.hasSession(), { code: 'storage_error' });
  assert.equal(await lockEnabled(), true);
  allowed = true;
  assert.equal(await cold.hasSession(), true);
  await cold.setProtection(false);
  assert.equal(await lockEnabled(), false);
  await cold.setProtection(true);
  allowed = false;
  const reconnect = createApiClient(config);
  await reconnect.clearSession();
  await reconnect.login(credentials);
  assert.equal(await lockEnabled(), false);
  assert.equal(await reconnect.hasSession(), true);
  await reconnect.clearSession();
});
