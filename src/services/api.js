import { createApiClient } from './apiClient.js';
import { tokenStore } from './tokenStore.js';

export { ApiError } from './apiErrors.js';

export const { api, publicApi, login, setProtection, hasSession, clearSession, onSessionExpired } = createApiClient({
  baseURL: process.env.EXPO_PUBLIC_API_URL,
  allowHttp: __DEV__,
  tokenStore,
});

export default api;
