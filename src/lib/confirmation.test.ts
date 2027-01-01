import assert from 'node:assert/strict';
import { test } from 'node:test';

import { lireRetour, messageErreurCompte } from './confirmation.ts';

test('lit le code de confirmation', () => {
  assert.deepEqual(lireRetour({ code: 'abc' }), { etat: 'code', code: 'abc' });
});

test('reconnaît un lien expiré, dans la requête ou après le dièse', () => {
  assert.deepEqual(lireRetour({ error: 'access_denied', error_code: 'otp_expired' }), { etat: 'refuse' });
  assert.deepEqual(lireRetour({ '#': 'error=access_denied&error_code=otp_expired' }), { etat: 'refuse' });
});

test('sans code ni erreur, l’adresse est confirmée', () => {
  assert.deepEqual(lireRetour({}), { etat: 'confirme' });
  assert.deepEqual(lireRetour({ '#': 'access_token=x&type=signup' }), { etat: 'confirme' });
});

test('traduit les erreurs connues et garde les autres', () => {
  assert.match(messageErreurCompte({ code: 'email_not_confirmed', message: 'Email not confirmed' }), /pas encore confirmée/);
  assert.equal(messageErreurCompte({ message: 'Autre' }), 'Autre');
});
