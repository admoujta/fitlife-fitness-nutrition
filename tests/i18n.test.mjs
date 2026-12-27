import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import core from '../src/i18n/messages.js';
import fitness from '../src/i18n/fitness.js';
import v4 from '../src/i18n/v4.js';
import { languages, makeLocale, normalizeDigits } from '../src/i18n/format.js';
import { languageSession } from '../src/i18n/preference.js';
import { accountErrors } from '../src/screens/auth/accountValues.js';
import { defaults, types, weekPlan, reconcile } from '../src/reminders/plan.js';

const messages = { ...core, ...fitness, ...v4 };
const languagesList = Object.keys(languages);
const locales = languagesList.map((lang) => makeLocale(lang, messages));

test('translated strings preserve all placeholders and interpolate only explicit parameters', () => {
  const fields = (text) => text.match(/\{\w+\}/g)?.sort() ?? [];
  for (const [source, pair] of Object.entries(messages)) {
    assert.equal(pair.length, 2, source);
    for (const translated of pair) {
      assert.ok(translated.trim(), source);
      assert.deepEqual(fields(translated), fields(source), source);
    }
  }
  for (const { t } of locales) {
    assert.ok(t('Modifier {food}', { food: 'A {food} $&' }).endsWith('A {food} $&'));
    assert.equal(t('constructor'), 'constructor');
    assert.equal(t(null), null);
  }
});

test('dynamic direction, localized UTC dates, numbers and input normalization', () => {
  const [fr, en, ar] = locales;
  assert.deepEqual(
    locales.map((l) => l.direction),
    ['ltr', 'ltr', 'rtl'],
  );
  assert.deepEqual(
    locales.map((l) => l.rtl),
    [false, false, true],
  );
  assert.match(fr.dayLabel('2026-12-21'), /lundi 21 décembre/);
  assert.match(en.dayLabel('2026-12-21'), /Monday, December 21/);
  assert.match(ar.dayLabel('2026-12-21'), /الاثنين/);
  assert.equal(fr.number(1.25, 2), '1,25');
  assert.equal(en.number(1.25, 2), '1.25');
  assert.equal(ar.number(1.25, 2), '١٫٢٥');
  assert.equal(ar.number(null), '—');
  assert.equal(ar.durationLabel(65), '١ س ٥ د');
  assert.equal(normalizeDigits('١۲٫٣٤'), '12.34');
  assert.equal(normalizeDigits('2026-12-21'), '2026-12-21');
});

test('food catalogue covers all reference rows and private names stay untouched', () => {
  const foods = JSON.parse(
    readFileSync(new URL('../backend/nutrition/data/reference_foods.json', import.meta.url), 'utf8'),
  );
  const [fr, en, ar] = locales;
  for (const food of foods) {
    assert.equal(fr.foodLabel(food), food.display_name_fr);
    assert.equal(en.foodLabel(food), food.name);
    assert.match(ar.foodLabel(food), /\p{Script=Arabic}/u, food.name);
  }
  for (const locale of locales) {
    assert.equal(
      locale.foodLabel({
        food_name: 'Apple · private id',
        food_name_fr: 'Pomme crue avec peau',
        source_reference: 'ai:1',
      }),
      'Pomme crue avec peau',
    );
  }
});

test('account errors use translated, bounded messages for unfamiliar server validation', () => {
  const errors = accountErrors(
    {
      status: 400,
      data: { email: ['Cette adresse e-mail est déjà utilisée.'], password: ['unexpected text'] },
    },
    locales[1].t,
  );
  assert.equal(errors.email, 'This email is already in use.');
  assert.match(errors.password, /^Use a less common password/);
});

test('language switch replaces scheduled notices without changing local times or requesting permission', async () => {
  const rows = Object.keys(types).map((kind) => ({ ...defaults(kind), enabled: true }));
  const scheduled = new Map();
  const driver = {
    list: async () => Array.from(scheduled.values()),
    cancel: async (id) => scheduled.delete(id),
    schedule: async (entry) => scheduled.set(entry.identifier, entry),
  };
  let previous;
  for (const { lang, t } of locales) {
    const plan = weekPlan(7, rows, 'Africa/Casablanca', lang);
    await reconcile(driver, plan);
    assert.deepEqual(scheduled, plan);
    const time = Array.from(plan.values()).map(({ trigger }) => trigger);
    if (previous) assert.deepEqual(time, previous);
    previous = time;
    const bed = Array.from(plan.values()).filter((entry) => entry.identifier.includes('.bedtime.'));
    assert.equal(bed.length, 7);
    assert.equal(bed[0].trigger.hour, 22);
    assert.equal(bed[0].content.title, t('Coucher'));
    for (const entry of plan.values()) {
      if (lang === 'ar') {
        assert.match(entry.content.body, /\p{Script=Arabic}/u);
        assert.match(entry.content.title, /\p{Script=Arabic}/u);
      }
    }
  }
});

function fakeStorage() {
  const items = new Map();
  return {
    setItem: async (key, value) => items.set(key, value),
    getItem: async (key) => items.get(key) ?? null,
  };
}

test('guest choices stay local, delayed server responses cannot overwrite the latest choice', async () => {
  const storage = fakeStorage();
  const events = [];
  const publish = (lang) => events.push(lang);
  const guest = languageSession(null, null, storage, publish);
  await guest.select('ar');
  await guest.select('constructor');
  assert.deepEqual(events, ['ar']);
  await languageSession(null, null, storage, publish).load();
  assert.deepEqual(events, ['ar', 'ar']);
  const started = Promise.withResolvers();
  const wait = Promise.withResolvers();
  const saved = [];
  const member = languageSession(
    1,
    {
      get: async () => {
        started.resolve();
        return wait.promise;
      },
      patch: async (url, data) => saved.push([url, data]),
    },
    storage,
    publish,
  );
  const loading = member.load();
  await started.promise;
  await member.select('en');
  wait.resolve({ data: { language: 'fr' } });
  await loading;
  assert.deepEqual(events, ['ar', 'ar', 'en']);
  assert.deepEqual(saved, [['preferences/', { language: 'en' }]]);
});

test('offline saves retry only for their account, a disposed session never publishes remote data', async () => {
  const storage = fakeStorage();
  const events = [];
  const publish = (lang, pending) => events.push([lang, pending]);
  const offline = async () => {
    throw new Error('offline');
  };
  const first = languageSession(7, { patch: offline }, storage, publish);
  await first.select('ar');
  assert.deepEqual(events.at(-1), ['ar', true]);
  first.dispose();
  const started = Promise.withResolvers();
  const wait = Promise.withResolvers();
  const second = languageSession(
    8,
    {
      get: async () => {
        started.resolve();
        return wait.promise;
      },
    },
    storage,
    publish,
  );
  const loading = second.load();
  await started.promise;
  second.dispose();
  wait.resolve({ data: { language: 'en' } });
  await loading;
  assert.deepEqual(events, [
    ['ar', false],
    ['ar', true],
  ]);
  const saved = [];
  await languageSession(
    7,
    {
      patch: async (path, data) => saved.push(data),
    },
    storage,
    publish,
  ).load();
  assert.deepEqual(saved, [{ language: 'ar' }]);
  assert.deepEqual(events.at(-1), ['ar', false]);
});
