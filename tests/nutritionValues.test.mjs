import assert from 'node:assert/strict';
import test from 'node:test';

import {
  isJournalDate, mealTimestampForDay, nutritionErrorMessage, parsePortion, previewMacros,
} from '../src/screens/nutrition/nutritionValues.js';

test('validates calendar dates before loading or saving the journal', () => {
  for (const day of ['2024-02-29', '2026-12-15', '9999-12-31']) {
    assert.equal(isJournalDate(day), true, day);
  }
  for (const day of ['2026-02-29', '2026-04-31', '2026-2-3', '0000-01-01', '2026-12-']) {
    assert.equal(isJournalDate(day), false, day);
  }
});

test('normalizes decimal quantities and enforces the API limits', () => {
  assert.deepEqual(parsePortion(' 1,5 '), { hundredths: 150, decimal: '1.50' });
  assert.deepEqual(parsePortion('.01'), { hundredths: 1, decimal: '0.01' });
  assert.deepEqual(parsePortion('100000'), { hundredths: 10_000_000, decimal: '100000.00' });
  for (const value of ['', '.', '0', '-1', '0.001', '100000.01', '1e2', '0x64']) {
    assert.equal(parsePortion(value), null, value);
  }
});

test('matches backend half-up rounding for calories and all macros', () => {
  const food = {
    calories_per_100g: '1.00',
    protein_per_100g: '3.00',
    carbs_per_100g: '7.00',
    fat_per_100g: '9.00',
  };
  assert.deepEqual(previewMacros(food, parsePortion('1.50')), {
    kcal: '0.02', protein: '0.05', carbs: '0.11', fat: '0.14',
  });
  assert.deepEqual(previewMacros(food, parsePortion('1.49')), {
    kcal: '0.01', protein: '0.04', carbs: '0.10', fat: '0.13',
  });
  assert.equal(
    previewMacros({ ...food, calories_per_100g: '999999.99' }, parsePortion('100000')).kcal,
    '999999990.00',
  );
});

test('displays authentication, field and network errors from the shared Axios client', () => {
  const fallback = 'Could not save.';
  for (const error of [{ status: 401 }, { code: 'session_expired' }]) {
    assert.equal(nutritionErrorMessage(error, fallback), 'Sign in to access your nutrition journal.');
  }
  assert.equal(nutritionErrorMessage({ data: { quantity_grams: ['Invalid quantity.'] } }, fallback),
    'Invalid quantity.');
  assert.equal(nutritionErrorMessage({ code: 'timeout', message: 'The API timed out.' }, fallback),
    'The API timed out.');
  assert.equal(nutritionErrorMessage(undefined, fallback), fallback);
});

test('moving a meal keeps its UTC time on the selected day', () => {
  assert.equal(
    mealTimestampForDay('2026-12-17', '2026-12-15T00:05:02.350Z'),
    '2026-12-17T00:05:02.350Z',
  );
});
