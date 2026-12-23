import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./ts-extension-hook.mjs', import.meta.url);

const { parseRecent, withRecent } = await import('../src/lib/recent.ts');

test('the page opened last comes first, each page once', () => {
  assert.deepEqual(withRecent(['/items/8', '/characters/5001'], '/characters/5001'), ['/characters/5001', '/items/8']);
  assert.deepEqual(withRecent([], '/story/avg-20043'), ['/story/avg-20043']);
});

test('the list stays short', () => {
  let list = [];
  for (let id = 1; id <= 40; id++) list = withRecent(list, `/items/${id}`);
  assert.equal(list.length, 12);
  assert.equal(list[0], '/items/40');
});

test('damaged or foreign entries are dropped', () => {
  assert.deepEqual(parseRecent(null), []);
  assert.deepEqual(parseRecent('{"a":1}'), []);
  assert.deepEqual(parseRecent('not json'), []);
  assert.deepEqual(parseRecent(JSON.stringify(['/items/8', 'https://example.com/x', '//example.com', '/items/8?q=1', 5, '/items/8'])), ['/items/8']);
});
