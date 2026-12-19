import assert from 'node:assert/strict';
import test, { mock } from 'node:test';
import { AxiosError } from 'axios';

import { createApiClient } from '../src/services/apiClient.js';
import {
  caloriesFromSummary, commonDashboardFailure, dashboardErrorMessage, parseGoalFields, utcWeek,
} from '../src/screens/dashboard/dashboardValues.js';

const payload = { daily_calorie_target: 2200, weekly_workout_target: 4 };
const goal = {
  id: 1,
  ...payload,
  created_at: '2026-12-16T12:00:00Z',
  updated_at: '2026-12-16T12:00:00Z',
};

let stored = null;
let respond;
const requests = [];
const { api, login, clearSession } = createApiClient({
  baseURL: 'https://fitlife.example/api/',
  tokenStore: {
    async read() { return stored; },
    async write(token) { stored = token; },
    async clear() { stored = null; },
  },
  async adapter(config) {
    requests.push(config);
    const { status = 200, data } = await respond(config);
    const response = { config, data, headers: {}, status, statusText: '' };
    if (status >= 400) {
      throw new AxiosError('HTTP response rejected', 'ERR_BAD_REQUEST', config, undefined, response);
    }
    return response;
  },
});

mock.module('../src/services/api.js', { exports: { api } });
const { getGoals, saveGoals } = await import('../src/services/dashboardService.js');

test.beforeEach(async () => {
  await clearSession();
  requests.length = 0;
  respond = ({ url }) => url === 'auth/token/'
    ? { data: { access: 'test-access', refresh: 'test-refresh' } }
    : { data: { goal } };
});

test('reads persisted goals through the shared authenticated client', async () => {
  await login({ username: 'test', password: 'test-only' });
  const { signal } = new AbortController();
  assert.deepEqual(await getGoals(signal), goal);
  const request = requests.at(-1);
  assert.equal(request.url, 'progress/goals/');
  assert.equal(request.method, 'get');
  assert.equal(request.signal, signal);
  assert.equal(request.headers.get('Authorization'), 'Bearer test-access');
});

test('distinguishes absent goals from an invalid response', async () => {
  respond = () => ({ data: { goal: null } });
  assert.equal(await getGoals(), null);
  respond = () => ({ data: {} });
  await assert.rejects(getGoals(), { code: 'invalid_response' });
});

test('saves both numbers with PUT and returns the confirmed server state', async () => {
  respond = () => ({ status: 201, data: { goal } });
  assert.deepEqual(await saveGoals(payload), goal);
  assert.equal(requests[0].url, 'progress/goals/');
  assert.equal(requests[0].method, 'put');
  assert.deepEqual(JSON.parse(requests[0].data), payload);
  respond = () => ({ data: { goal: null } });
  await assert.rejects(saveGoals(payload), { code: 'invalid_response' });
});

test('propagates HTTP rejection and network failure to the screen', async () => {
  respond = () => ({ status: 400, data: { daily_calorie_target: ['Invalid value.'] } });
  await assert.rejects(saveGoals(payload), { code: 'http_error', status: 400 });
  respond = config => { throw new AxiosError('offline', 'ERR_NETWORK', config); };
  await assert.rejects(getGoals(), error => {
    assert.match(dashboardErrorMessage(error, ''), /Vérifie ta connexion/);
    return error.code === 'network_error';
  });
});

test('missing JWT produces a sign-in message without attempting refresh', async () => {
  respond = () => ({ status: 401 });
  await assert.rejects(getGoals(), error => {
    assert.match(dashboardErrorMessage(error, ''), /^Connecte-toi/);
    return error.status === 401;
  });
  assert.equal(requests.length, 1);
});

test('expired JWT with rejected refresh produces a reconnect message', async () => {
  await login({ username: 'test', password: 'test-only' });
  respond = () => ({ status: 401 });
  await assert.rejects(getGoals(), error => {
    assert.match(dashboardErrorMessage(error, ''), /session a expiré/);
    return error.code === 'session_expired';
  });
  assert.deepEqual(requests.map(request => request.url), [
    'auth/token/', 'progress/goals/', 'auth/token/refresh/',
  ]);
  assert.equal(stored, null);
});

test('validates integer form values and inclusive goal limits', () => {
  assert.deepEqual(parseGoalFields(' 500 ', '0'), {
    daily_calorie_target: 500, weekly_workout_target: 0,
  });
  assert.deepEqual(parseGoalFields('10000', '21'), {
    daily_calorie_target: 10000, weekly_workout_target: 21,
  });
  for (const [calories, workouts] of [
    ['', '4'], ['2200', ''], ['499', '4'], ['10001', '4'], ['2200', '-1'],
    ['2.2e3', '4'], ['2200.5', '4'], ['2200', '22'], ['2200', '1.5'],
  ]) {
    assert.equal(parseGoalFields(calories, workouts), null);
  }
});

test('progress dates use seven consecutive UTC days across year boundaries', () => {
  assert.deepEqual(utcWeek(new Date('2027-01-04T00:30:00+02:00')), [
    '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31',
    '2027-01-01', '2027-01-02', '2027-01-03',
  ]);
});

test('progress distinguishes an empty day from a recorded zero-calorie meal', () => {
  assert.equal(caloriesFromSummary({ entries_count: 0, totals: { calories: 0 } }), null);
  assert.equal(caloriesFromSummary({ entries_count: 1, totals: { calories: 0 } }), 0);
  assert.equal(caloriesFromSummary({ entries_count: 2, totals: { calories: 360 } }), 360);
});

test('Home displays one shared connectivity failure when both API calls fail', () => {
  const error = { code: 'network_error' };
  const first = { status: 'rejected', reason: error };
  const second = { status: 'rejected', reason: { code: 'network_error' } };
  assert.equal(commonDashboardFailure(first, second), error);
  assert.equal(commonDashboardFailure(first, { status: 'fulfilled', value: null }), null);
  assert.equal(commonDashboardFailure({ status: 'fulfilled', value: {} }, second), null);
  assert.equal(commonDashboardFailure(
    { status: 'fulfilled', value: {} },
    { status: 'fulfilled', value: null },
  ), null);
});

test('Home reports authentication failures and preserves distinct endpoint errors', () => {
  const failure = { code: 'session_expired', status: 401 };
  assert.equal(commonDashboardFailure(
    { status: 'fulfilled', value: {} },
    { status: 'rejected', reason: failure },
  ), failure);
  assert.equal(commonDashboardFailure(
    { status: 'rejected', reason: { code: 'network_error' } },
    { status: 'rejected', reason: { code: 'http_error', status: 404 } },
  ), null);
});
