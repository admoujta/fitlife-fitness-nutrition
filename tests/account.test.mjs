import assert from 'node:assert/strict';
import test, { mock } from 'node:test';
import { initials, validateIdentity, accountErrors, strength } from '../src/screens/auth/accountValues.js';

test('initials use the connected identity and support legacy accounts', () => {
  assert.equal(initials({ first_name: 'Éva', last_name: 'Martin' }), 'ÉM');
  assert.equal(initials({ username: 'adam', first_name: '', last_name: '' }), 'A');
  assert.equal(initials(null), '');
});

test('registration feedback checks required fields and compares passwords exactly', () => {
  const invalid = validateIdentity({
    username: 'two words',
    email: 'missing',
    password: '12345678',
    password_confirm: '12345678 ',
  });
  assert.deepEqual(Object.keys(invalid), ['username', 'email', 'password', 'password_confirm']);
  assert.deepEqual(validateIdentity({ username: 'éva-2', email: 'me@example.test' }), {});
  assert.equal(strength(''), 0);
  assert.equal(strength('1234567890'), 1);
  assert.equal(strength('Lemon-Summer-3'), 4);
});

test('form errors only use known fields from a validation response', () => {
  const data = { username: ['Indisponible'], email: ['Déjà utilisé'], detail: 'internal' };
  assert.deepEqual(accountErrors({ status: 400, data }), { username: 'Indisponible', email: 'Déjà utilisé' });
  assert.deepEqual(accountErrors({ status: 500, data }), {});
});

const calls = [];
const identity = { id: 4, username: 'user' };
const profile = { first_name: 'Maya', fitness_goal: 'maintenance' };
const api = {
  async get(path) {
    calls.push(path);
    return { data: path === 'auth/me/' ? identity : profile };
  },
  async patch(path, fields) {
    calls.push(path);
    return { data: { ...profile, ...fields } };
  },
};
const publicApi = {
  async post(path) {
    calls.push(path);
  },
};
mock.module('../src/services/api.js', { exports: { api, publicApi } });
const account = await import('../src/services/accountService.js');

test('registration is public while profile requests always address the current account', async () => {
  await account.registerAccount({ username: 'user' });
  assert.deepEqual(await account.getAccount(), { ...identity, ...profile });
  assert.equal((await account.updateProfile({ first_name: 'Nina' })).first_name, 'Nina');
  assert.deepEqual(calls, ['auth/register/', 'auth/me/', 'profile/', 'profile/']);
});
