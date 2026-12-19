import assert from 'node:assert/strict';
import test from 'node:test';

import { authErrorMessage } from '../src/screens/auth/authMessages.js';

test('authentication failures have distinct messages from unavailable API and a timeout', () => {
  assert.match(authErrorMessage({ status: 401 }, true), /mot de passe incorrect/);
  assert.match(authErrorMessage({ code: 'session_expired', status: 401 }), /session a expiré/);
  assert.match(authErrorMessage({ code: 'network_error' }, true), /serveur est démarré/);
  assert.match(authErrorMessage({ code: 'timeout' }), /trop de temps/);
  assert.match(authErrorMessage({ code: 'configuration_error' }), /configuration Expo/);
  assert.match(authErrorMessage({ status: 400 }), /informations saisies/);
  assert.equal(authErrorMessage({ status: 403 }), 'Accès refusé.');
  assert.match(authErrorMessage({ status: 404 }), /introuvable/);
  assert.match(authErrorMessage({ code: 'server_error', status: 500 }), /serveur FitLife rencontre une erreur/);
});
