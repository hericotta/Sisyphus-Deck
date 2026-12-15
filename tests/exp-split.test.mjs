import assert from 'node:assert/strict';
import { register } from 'node:module';
import test from 'node:test';

register('./ts-extension-hook.mjs', import.meta.url);
const { splitExp } = await import('../src/lib/ascension.ts');

const ITEMS = [['s', 300], ['m', 900], ['l', 2700]];

test('splitExp fills largest first and never falls short', () => {
  assert.deepEqual(splitExp(0, ITEMS), []);
  assert.deepEqual(splitExp(2700, ITEMS), [['l', 1]]);
  assert.deepEqual(splitExp(3900, ITEMS), [['l', 1], ['m', 1], ['s', 1]]);
  // 135 left after nothing fits: one smallest item covers it.
  assert.deepEqual(splitExp(135, ITEMS), [['s', 1]]);
  // 2700 + 900 + 2*300 = 4200, 50 short -> one more small.
  assert.deepEqual(splitExp(4250, ITEMS), [['l', 1], ['m', 1], ['s', 3]]);
  for (const total of [1, 299, 301, 949999, 123457]) {
    const covered = splitExp(total, ITEMS).reduce((sum, [key, n]) => sum + n * Object.fromEntries(ITEMS)[key], 0);
    assert.ok(covered >= total && covered - total < 300, `total ${total} covered ${covered}`);
  }
});
