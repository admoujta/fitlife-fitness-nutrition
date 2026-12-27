import assert from 'node:assert/strict';
import test, { mock } from 'node:test';
import { makeLocale } from '../src/i18n/format.js';
import v4 from '../src/i18n/v4.js';

const api = {
  get: async (url) => ({ data: { image: url } }),
  post: async (url, body, options) => ({ data: { url, body, timeout: options.timeout } }),
};
mock.module('../src/services/api.js', { exports: { api } });
const { demoCoach, demoVision, getDemoPhoto, askCoach, analyze } =
  await import('../src/services/intelligenceService.js');

test('Gemini demo sends only a public sample or a question ID and explicit consent', async () => {
  assert.equal(await getDemoPhoto(), 'ai/vision/sample/');
  for (const language of ['fr', 'en', 'ar']) {
    const common = { language, consent: true, google_demo: true };
    assert.deepEqual(await demoCoach(7, 'short', language, true), {
      url: 'ai/conversations/7/messages/',
      body: { ...common, prompt: 'short' },
      timeout: 35000,
    });
    assert.deepEqual(await demoVision(language, true), {
      url: 'ai/vision/',
      body: { ...common, sample: 'apple' },
      timeout: 35000,
    });
  }
  assert.equal((await demoVision('en', false)).body.google_demo, false);
  assert.equal((await demoCoach(1, 'plan', 'fr', false)).body.consent, false);
});

test('OpenAI requests never imply consent to Google', async () => {
  assert.deepEqual((await askCoach(3, 'question', 'fr', true, true)).body, {
    content: 'question',
    language: 'fr',
    share_context: true,
    consent: true,
  });
  assert.deepEqual((await analyze('photo', 'en', true)).body, {
    image: 'photo',
    language: 'en',
    consent: true,
  });
});

test('Google notices identify the recipient and human review in each language', () => {
  for (const [language, review] of [
    ['fr', /personnes/],
    ['en', /humans/],
    ['ar', /أشخاص/],
  ]) {
    const { t } = makeLocale(language, v4);
    const notice = t(
      'FitLife conserve les résultats. Google peut utiliser les échanges pour améliorer ses services et les faire examiner par des personnes.',
    );
    assert.match(notice, review);
    assert.match(notice, /Google/);
    assert.match(t('Je suis majeur et j’autorise Google à analyser cette photo publique.'), /Google/);
  }
});

test('approved Google payloads bind consent to provider and workout options', async () => {
  const plan = { days: 2, equipment: 'bodyweight' };
  const { body } = await askCoach(4, 'برنامج', 'ar', false, true, true, plan);
  assert.deepEqual(body, {content: 'برنامج', language: 'ar', share_context: false, consent: true, google_paid: true, plan});
  assert.equal((await analyze('photo', 'fr', false, true)).body.google_paid, false);
  assert.equal((await analyze('photo', 'en', true, true)).body.google_paid, true);
});

test('local inference requires a separate consent and never requests a cloud provider', async () => {
  const plan = { days: 1, equipment: 'gym' };
  const chat = await askCoach(4, 'Hello', 'en', false, true, false, plan, true);
  assert.deepEqual(chat.body, {
    content: 'Hello', language: 'en', share_context: false, consent: true, local_inference: true, plan,
  });
  assert.equal(chat.timeout, 100000);
  const image = await analyze('photo', 'fr', false, false, true);
  assert.deepEqual(image.body, { image: 'photo', language: 'fr', consent: false, local_inference: false });
});
