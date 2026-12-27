import assert from 'node:assert/strict';
import test from 'node:test';
import { AxiosError, CanceledError } from 'axios';

import { createApiClient } from '../src/services/apiClient.js';

const baseURL = 'https://fitlife.example/api/';
const credentials = { username: 'fitlife_test', password: 'test-only-password' };
const tokens = { access: 'first-access', refresh: 'refresh-token' };
const user = { id: 1, username: 'fitlife_test', email: 'fitlife@example.test' };

function buildClient(handler, { initialRefresh = null, ...overrides } = {}) {
  let stored = initialRefresh;
  const requests = [];
  const tokenStore = {
    async read() { return stored; },
    async write(token) { stored = token; },
    async clear() { stored = null; },
  };
  const client = createApiClient({
    baseURL,
    tokenStore,
    async adapter(config) {
      const request = {
        path: config.url,
        authorization: config.headers.get('Authorization'),
        accept: config.headers.get('Accept'),
        timeout: config.timeout,
        data: config.data ? JSON.parse(config.data) : null,
      };
      requests.push(request);
      const { status = 200, data } = await handler(request);
      const response = { config, data, headers: {}, status, statusText: '' };
      if (status >= 400) {
        throw new AxiosError('private internal details', 'ERR_BAD_REQUEST', config, undefined, response);
      }
      return response;
    },
    ...overrides,
  });

  return { ...client, requests, stored: () => stored };
}

test('login, authenticated requests, public health and logout use the appropriate headers', async () => {
  const client = buildClient(({ path, authorization }) => {
    if (path === 'auth/token/') return { data: tokens };
    if (path === 'health/') return { data: { status: 'success' } };
    if (!authorization) return { status: 401 };
    return { data: user };
  });

  await client.login(credentials);
  assert.equal(client.stored(), tokens.refresh);
  const profile = await client.api.get('auth/me/');
  assert.deepEqual(profile.data, user);
  await client.publicApi.get('health/', { headers: { Authorization: 'Bearer ignored' } });

  await client.clearSession();
  assert.equal(client.stored(), null);
  await assert.rejects(client.api.get('auth/me/'), { code: 'http_error', status: 401 });
  assert.deepEqual(client.requests.map(({ authorization }) => authorization), [
    undefined, 'Bearer first-access', undefined, undefined,
  ]);
  assert.deepEqual(client.requests[0].data, credentials);
  assert.equal(client.requests[0].accept, 'application/json');
  assert.equal(client.requests[0].timeout, 10_000);
});

test('a stored refresh token restores the session before the first protected request', async () => {
  const client = buildClient(({ path }) => (
    path === 'auth/token/refresh/' ? { data: { access: 'restored-access' } } : { data: user }
  ), { initialRefresh: tokens.refresh });

  assert.deepEqual((await client.api.get('auth/me/')).data, user);
  assert.deepEqual(client.requests.map(({ path }) => path), ['auth/token/refresh/', 'auth/me/']);
  assert.deepEqual(client.requests[0].data, { refresh: tokens.refresh });
  assert.equal(client.requests[0].authorization, undefined);
  assert.equal(client.requests[1].authorization, 'Bearer restored-access');
});

test('concurrent and late 401 responses share one refresh and replay each request once', async () => {
  const lateResponse = Promise.withResolvers();
  const lateRequestSent = Promise.withResolvers();
  const client = buildClient(async ({ path, authorization }) => {
    if (path === 'auth/token/') return { data: tokens };
    if (path === 'auth/token/refresh/') return { data: { access: 'next-access' } };
    if (authorization === 'Bearer next-access') return { data: user };
    if (path.endsWith('?late=1')) {
      lateRequestSent.resolve();
      await lateResponse.promise;
    }
    return { status: 401 };
  });
  await client.login(credentials);

  const late = client.api.get('auth/me/?late=1');
  await lateRequestSent.promise;
  const responses = await Promise.all([client.api.get('auth/me/'), client.api.get('auth/me/')]);
  lateResponse.resolve();
  responses.push(await late);
  assert.deepEqual(responses.map(({ data }) => data), [user, user, user]);
  assert.equal(client.requests.filter(({ path }) => path === 'auth/token/refresh/').length, 1);
  assert.equal(client.requests.filter(({ authorization }) => authorization === 'Bearer next-access').length, 3);
});

test('an expired refresh clears the session and notifies subscribers once', async () => {
  const client = buildClient(() => ({ status: 401, data: { code: 'token_not_valid' } }), {
    initialRefresh: tokens.refresh,
  });
  let events = 0;
  const unsubscribe = client.onSessionExpired(() => { events += 1; });
  const results = await Promise.allSettled([client.api.get('auth/me/'), client.api.get('auth/me/')]);

  assert.deepEqual(results.map(({ reason }) => reason.code), ['session_expired', 'session_expired']);
  assert.equal(client.stored(), null);
  assert.equal(events, 1);
  assert.equal(client.requests.length, 1);
  unsubscribe();
});

test('a second 401 and a 403 stop retrying', async () => {
  for (const status of [401, 403]) {
    const client = buildClient(({ path }) => {
      if (path === 'auth/token/') return { data: tokens };
      if (path === 'auth/token/refresh/') return { data: { access: 'next-access' } };
      return { status };
    });
    await client.login(credentials);

    await assert.rejects(client.api.get('auth/me/'), { code: 'http_error', status });
    assert.equal(client.requests.length, status === 401 ? 4 : 2);
  }
});

test('transient refresh failures preserve the stored token for a later request', async () => {
  let available = false;
  const client = buildClient(({ path }) => {
    if (path !== 'auth/token/refresh/') return { data: user };
    if (!available) throw new AxiosError('private URL details', 'ETIMEDOUT');
    return { data: { access: 'next-access' } };
  }, { initialRefresh: tokens.refresh });

  await assert.rejects(client.api.get('auth/me/'), { code: 'timeout' });
  assert.equal(client.stored(), tokens.refresh);
  available = true;
  assert.deepEqual((await client.api.get('auth/me/')).data, user);
});

test('logout during refresh cannot restore a previous session or replay its request', async () => {
  const response = Promise.withResolvers();
  const refreshing = Promise.withResolvers();
  const client = buildClient(() => {
    refreshing.resolve();
    return response.promise;
  }, { initialRefresh: tokens.refresh });

  const request = client.api.get('auth/me/');
  await refreshing.promise;
  await client.clearSession();
  response.resolve({ data: { access: 'old-access' } });

  await assert.rejects(request, { code: 'session_changed' });
  assert.equal(client.stored(), null);
  assert.deepEqual(client.requests.map(({ path }) => path), ['auth/token/refresh/']);
});

test('logout while login is pending discards the delayed token pair', async () => {
  const response = Promise.withResolvers();
  const loginSent = Promise.withResolvers();
  const client = buildClient(() => {
    loginSent.resolve();
    return response.promise;
  });

  const login = client.login(credentials);
  await loginSent.promise;
  await client.clearSession();
  response.resolve({ data: tokens });

  await assert.rejects(login, { code: 'session_changed' });
  assert.equal(client.stored(), null);
});

test('a successful response from a previous session is discarded', async () => {
  const response = Promise.withResolvers();
  const sent = Promise.withResolvers();
  const client = buildClient(({ path }) => {
    if (path === 'auth/token/') return { data: tokens };
    sent.resolve();
    return response.promise;
  });

  await client.login(credentials);
  const request = client.api.get('auth/me/');
  await sent.promise;
  await client.clearSession();
  response.resolve({ data: user });

  await assert.rejects(request, { code: 'session_changed' });
});

test('invalid API configuration and foreign request URLs fail before sending credentials', async () => {
  for (const baseURL of [undefined, 'http://fitlife.example/api/', 'https://role:secret@fitlife.example/api/']) {
    const client = buildClient(() => assert.fail('unexpected request'), { baseURL });
    await assert.rejects(client.login(credentials), { code: 'configuration_error' });
  }

  const client = buildClient(() => assert.fail('unexpected request'));
  for (const path of ['https://other.example/me/', '//other.example/me/', '../admin/', '%2e%2e/admin/']) {
    await assert.rejects(client.api.get(path), { code: 'configuration_error' });
  }
  await assert.rejects(client.api.get('auth/me/', { baseURL: 'https://other.example/' }), {
    code: 'configuration_error',
  });
  assert.equal(client.requests.length, 0);
});

test('network, HTTP, cancellation and server errors are normalized without Axios metadata', async () => {
  const validation = { username: ['This field is required.'] };
  const client = buildClient(({ path }) => {
    if (path === 'network/') throw new AxiosError('private URL details', 'ERR_NETWORK');
    if (path === 'cancelled/') throw new CanceledError();
    if (path === 'server/') return { status: 500, data: 'private HTML trace' };
    return { status: 400, data: validation };
  });

  await assert.rejects(client.publicApi.get('network/'), { code: 'network_error', status: null });
  await assert.rejects(client.publicApi.get('cancelled/'), { code: 'cancelled', status: null });
  await assert.rejects(client.publicApi.get('server/'), { code: 'server_error', data: null });
  await assert.rejects(client.login(credentials), (error) => {
    assert.equal(error.code, 'http_error');
    assert.equal(error.status, 400);
    assert.deepEqual(error.data, validation);
    assert.equal(error.config, undefined);
    assert.equal(error.request, undefined);
    return true;
  });
  assert.equal(client.requests.length, 4);
});

test('invalid token responses and unavailable secure storage surface explicit errors', async () => {
  const client = buildClient(() => ({ data: { access: tokens.access } }));
  await assert.rejects(client.login(credentials), { code: 'invalid_response' });
  assert.equal(client.stored(), null);

  const brokenStore = buildClient(() => assert.fail('unexpected request'), {
    tokenStore: {
      async read() { throw new Error('native storage diagnostics'); },
    },
  });
  await assert.rejects(brokenStore.api.get('auth/me/'), {
    code: 'storage_error',
    message: 'Secure session storage is unavailable.',
  });
});

test('session detection restores storage once without sending a private request', async () => {
  const empty = buildClient(() => assert.fail('unexpected request'));
  assert.equal(await empty.hasSession(), false);
  const restored = buildClient(() => assert.fail('unexpected request'), { initialRefresh: tokens.refresh });
  assert.deepEqual(await Promise.all([restored.hasSession(), restored.hasSession()]), [true, true]);
  await restored.clearSession();
  assert.equal(await restored.hasSession(), false);
  assert.equal(restored.requests.length, 0);
});

test('a failed session restore can be retried without logging out', async () => {
  let available = false;
  const client = buildClient(() => assert.fail('unexpected request'), {
    tokenStore: {
      async read() {
        if (!available) throw new Error('unavailable');
        return tokens.refresh;
      },
      async clear() { assert.fail('unexpected logout'); },
    },
  });
  await assert.rejects(client.hasSession(), { code: 'storage_error' });
  available = true;
  assert.equal(await client.hasSession(), true);
});

test('logout queued during secure storage migration cannot resurrect the previous session', async () => {
  const started = Promise.withResolvers();
  const finish = Promise.withResolvers();
  let persisted;
  const client = buildClient(() => ({data: tokens}), {tokenStore: {
    async write(token) { persisted = token; },
    async clear() { persisted = null; },
    async protect(token) { started.resolve(); await finish.promise; persisted = token; },
  }});
  await client.login(credentials);
  const protection = client.setProtection(true);
  await started.promise;
  const logout = client.clearSession();
  finish.resolve();
  await assert.rejects(protection, {code: 'session_changed'});
  await logout;
  assert.equal(persisted, null);
  assert.equal(await client.hasSession(), false);
});

test('development HTTP is limited to local addresses, release always requires HTTPS', async () => {
  for (const host of ['localhost', '127.0.0.1', '[::1]', '10.0.2.2', '192.168.0.10', '172.31.1.1']) {
    const baseURL = 'http://' + host + ':8001/api/';
    await buildClient(() => ({ data: tokens }), { baseURL, allowHttp: true }).login(credentials);
    await assert.rejects(buildClient(() => assert.fail(), { baseURL }).login(credentials), { code: 'configuration_error' });
  }
  for (const host of ['192.168.1.4.example.org', 'localhost.example.com', '192.168.1.999', '172.32.0.1', '010.0.1.1', 'example.com']) {
    const client = buildClient(() => assert.fail(), { baseURL: 'http://' + host, allowHttp: true });
    await assert.rejects(client.login(credentials), { code: 'configuration_error' });
  }
});
