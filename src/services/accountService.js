import { api, publicApi } from './api.js';
import { ApiError } from './apiErrors.js';

/** @param {AbortSignal} [signal] */
export async function getAccount(signal) {
  const { data: identity } = await api.get('auth/me/', { signal });
  const { data: profile } = await api.get('profile/', { signal });
  if (!identity?.id || !identity.username || !profile?.fitness_goal) {
    throw new ApiError('invalid_response', 'Invalid account response.');
  }
  return { ...identity, ...profile };
}

/** @param {Record<string, string>} fields */
export async function registerAccount(fields) {
  await publicApi.post('auth/register/', fields);
}

/** @param {Record<string, string>} fields */
export async function updateProfile(fields) {
  const { data } = await api.patch('profile/', fields);
  return data;
}
