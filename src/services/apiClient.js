import { create, isAxiosError } from 'axios';

import { ApiError, normalizeApiError } from './apiErrors.js';

/**
 * @typedef {{ read: () => Promise<string | null>, write: (token: string) => Promise<void>,
 *   protect?: (token: string, enabled: boolean) => Promise<void>, clear: () => Promise<void> }} TokenStore
 * @typedef {{ access: string | null, refresh: string }} Session
 * @typedef {import('axios').InternalAxiosRequestConfig & {
 *   sessionVersion?: number, retried?: boolean
 * }} SessionRequest
 */

/** @param {string} url */
function localHTTP(url) {
  const host = /^http:\/\/(\[::1\]|localhost|[\d.]+)(?=[:/])/.exec(url)?.[1];
  if (host === 'localhost' || host === '[::1]') return true;
  const parts = host?.split('.');
  if (!parts || parts.length !== 4 || parts.some(x => !/^(0|[1-9]\d{0,2})$/.test(x) || +x > 255)) return false;
  const [a, b] = parts.map(Number);
  return a === 10 || a === 127 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31);
}

/** @param {unknown} token */
function validToken(token) {
  return typeof token === 'string' && token.length > 0;
}

function sessionChanged() {
  return new ApiError('session_changed', 'The request belongs to a previous session.');
}

/**
 * @param {object} options
 * @param {string | undefined} options.baseURL
 * @param {boolean} [options.allowHttp]
 * @param {TokenStore} options.tokenStore
 * @param {import('axios').AxiosAdapter} [options.adapter]
 */
export function createApiClient({ baseURL, allowHttp = false, tokenStore, adapter }) {
  const url = baseURL ? `${baseURL.trim().replace(/\/+$/, '')}/` : '';
  const validURL = /^https?:\/\/(?:[a-z\d.-]+|\[[a-f\d:]+\])(?::\d{1,5})?(?:\/[a-z\d._~/-]*)?\/$/i;
  const options = {
    baseURL: url,
    adapter,
    timeout: 10_000,
    headers: { Accept: 'application/json' },
    allowAbsoluteUrls: false,
    withXSRFToken: false,
  };
  const publicApi = create(options);
  const api = create(options);

  /** @type {Session | null | undefined} */
  let session;
  let version = 0;
  let loginAttempt = 0;
  /** @type {Promise<unknown>} */
  let storageQueue = Promise.resolve();
  /** @type {{ version: number, promise: Promise<void> } | undefined} */
  let refreshInFlight;
  /** @type {Set<() => void>} */
  const listeners = new Set();

  /** @param {SessionRequest} request */
  function validateRequest(request) {
    if (!validURL.test(url) || (!url.startsWith('https://') && !(allowHttp && localHTTP(url)))) {
      throw new ApiError('configuration_error', 'Configure EXPO_PUBLIC_API_URL with a valid API URL.');
    }
    const path = request.url ?? '';
    if (
      request.baseURL !== url
      || !path
      || /^(?:\/|[a-z][a-z\d+.-]*:)|[\s\\]/i.test(path)
      || /(?:^|\/)(?:\.|%2e){1,2}(?=\/|[?#]|$)/i.test(path)
    ) {
      throw new ApiError('configuration_error', 'Use a relative path within the FitLife API.');
    }
    // Authorization is owned by the session, and public endpoints send none.
    request.headers.delete('Authorization');
    return request;
  }

  /** @template T @param {() => Promise<T>} operation */
  function withStorage(operation) {
    const result = storageQueue.then(operation);
    storageQueue = result.catch(() => {});
    return result.catch((error) => {
      if (error instanceof ApiError) throw error;
      throw new ApiError('storage_error', 'Secure session storage is unavailable.');
    });
  }

  async function restoreSession() {
    if (session !== undefined) return;

    await withStorage(async () => {
      if (session !== undefined) return;
      const previousVersion = version;
      const refresh = await tokenStore.read();
      if (version === previousVersion) session = refresh ? { access: null, refresh } : null;
    });
  }

  function invalidateSession() {
    version += 1;
    session = null;
    return withStorage(() => tokenStore.clear());
  }

  async function clearSession({ revoke = false } = {}) {
    const refresh = session?.refresh;
    loginAttempt += 1;
    const cleared = invalidateSession();
    // Local logout must also work offline, and never wait on Vercel.
    if (revoke && refresh) publicApi.post('auth/logout/', { refresh }, { timeout: 5000 }).catch(() => {});
    await cleared;
  }

  /** @param {{ username: string, password: string }} credentials */
  async function login(credentials) {
    const attempt = ++loginAttempt;
    const { data } = await publicApi.post('auth/token/', credentials);
    if (!validToken(data?.access) || !validToken(data?.refresh)) {
      throw new ApiError('invalid_response', 'The API returned an invalid token pair.');
    }

    await withStorage(async () => {
      if (attempt !== loginAttempt) throw sessionChanged();
      const previousVersion = version;
      await tokenStore.write(data.refresh);
      if (version !== previousVersion) throw sessionChanged();
      version += 1;
      session = { access: data.access, refresh: data.refresh };
    });
  }

  /** @param {number} refreshVersion */
  function refreshAccess(refreshVersion) {
    if (version !== refreshVersion || !session) throw sessionChanged();
    if (refreshInFlight?.version === refreshVersion) return refreshInFlight.promise;

    const { refresh } = session;
    const promise = publicApi.post('auth/token/refresh/', { refresh }).then(
      ({ data }) => {
        if (version !== refreshVersion) throw sessionChanged();
        if (!validToken(data?.access)) {
          throw new ApiError('invalid_response', 'The API returned an invalid access token.');
        }
        session = { access: data.access, refresh };
      },
      async (error) => {
        if (error.status !== 400 && error.status !== 401) throw error;
        await storageQueue;
        if (version !== refreshVersion) throw sessionChanged();

        const cleanup = invalidateSession();
        const expiredVersion = version;
        try {
          await cleanup;
        } finally {
          if (version === expiredVersion) {
            for (const listener of listeners) listener();
          }
        }
        throw new ApiError('session_expired', 'Please sign in again.', error.status);
      },
    ).finally(() => {
      if (refreshInFlight?.version === refreshVersion) refreshInFlight = undefined;
    });

    refreshInFlight = { version: refreshVersion, promise };
    return promise;
  }

  publicApi.interceptors.request.use(validateRequest);
  publicApi.interceptors.response.use(undefined, (error) => Promise.reject(normalizeApiError(error)));

  api.interceptors.request.use(async (/** @type {SessionRequest} */ request) => {
    validateRequest(request);
    const requestVersion = request.sessionVersion ?? version;
    await restoreSession();
    if (requestVersion !== version) throw sessionChanged();

    request.sessionVersion = requestVersion;
    if (session && !session.access) await refreshAccess(requestVersion);
    if (requestVersion !== version) throw sessionChanged();
    if (session?.access) request.headers.set('Authorization', `Bearer ${session.access}`);
    return request;
  });

  api.interceptors.response.use((response) => {
    /** @type {SessionRequest} */
    const request = response.config;
    if (request.sessionVersion !== version) throw sessionChanged();
    return response;
  }, async (error) => {
    const normalized = normalizeApiError(error);
    /** @type {SessionRequest | undefined} */
    const request = isAxiosError(error) ? error.config : undefined;
    if (!request) throw normalized;
    if (request.sessionVersion !== version) throw sessionChanged();
    if (normalized.status !== 401 || request.retried || !session) throw normalized;
    if (request.signal?.aborted) throw new ApiError('cancelled', 'The request was cancelled.');

    // Another request may already have replaced the access token while this 401 was in flight.
    if (request.headers.get('Authorization') === `Bearer ${session.access}`) {
      await refreshAccess(version);
    }
    const replay = { ...request, retried: true };
    return api.request(replay);
  });

  return {
    api,
    publicApi,
    login,
    clearSession,
    /** @param {boolean} enabled */
    async setProtection(enabled) {
      const previousVersion = version;
      await withStorage(async () => {
        if (version !== previousVersion || !session || !tokenStore.protect) throw sessionChanged();
        await tokenStore.protect(session.refresh, enabled);
        if (version !== previousVersion) throw sessionChanged();
      });
    },
    async hasSession() {
      await restoreSession();
      return session !== null && session !== undefined;
    },
    /** @param {() => void} listener */
    onSessionExpired(listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
  };
}
