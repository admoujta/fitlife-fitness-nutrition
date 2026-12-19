import test from 'node:test';
import assert from 'node:assert/strict';
import { validBarcode, portionAmount, labelValues } from '../src/screens/nutrition/productValues.js';
import { parsePortion } from '../src/screens/nutrition/nutritionValues.js';

test('scanner keeps leading zeros and rejects incomplete codes', () => {
  assert.ok(validBarcode('001234567890'));
  for (const code of ['', '00000000', '123', 'abc12345', '1234567890', '123456789012345'])
    assert.equal(validBarcode(code), false);
});
test('unknown nutrients remain missing while portions round half up', () => {
  const amount = parsePortion('1,5');
  assert.equal(portionAmount(null, amount), null);
  assert.equal(portionAmount('0.00', amount), 0);
  assert.equal(portionAmount('3.00', amount), 0.05);
});
test('manual labels require all journal fields including explicit zeros', () => {
  const food = { name: 'Test', calories: '120', protein: '0', carbs: '29', fat: '0,5' };
  assert.equal(labelValues(food).fat, '0.5');
  assert.equal(labelValues(food).salt, undefined);
  for (const bad of [{ protein: '' }, { fat: '-1' }, { carbs: '101' }, { salt: '0.001' }])
    assert.equal(labelValues({ ...food, ...bad }), null);
});
