import assert from 'node:assert/strict';
import fs from 'node:fs';
import { register } from 'node:module';
import path from 'node:path';
import test from 'node:test';

register('./ts-extension-hook.mjs', import.meta.url);

const { byId, byRarity, neighbours, placeOf } = await import('../src/lib/server/neighbours.ts');
const read = (name) => JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../data/normalized', name), 'utf8'));

test('a detail page links the records before and after it in its list', () => {
  const list = [
    { id: 1, rareLevel: 3, path: '/a/1', name: 'a' },
    { id: 2, rareLevel: 5, path: '/a/2', name: 'b' },
    { id: 3, rareLevel: 5, path: '/a/3', name: 'c', stageIndex: '0-3' }
  ];
  const ids = (id, order) => Object.values(neighbours(list, id, order)).map((entry) => entry?.path ?? null);
  assert.deepEqual(ids(1, byId), [null, '/a/2']);
  assert.deepEqual(ids(3, byId), ['/a/2', null]);
  // The list of characters: 3, 2, 1.
  assert.deepEqual(ids(2, byRarity), ['/a/3', '/a/1']);
  assert.deepEqual(ids(9, byId), [null, null]);
  assert.equal(neighbours(list, 2, byId).next.index, '0-3');
  assert.deepEqual(list.map((entry) => entry.id), [1, 2, 3], 'the shared list keeps its order');
});

test('following "next" visits every character, Tidemark and stage once', () => {
  for (const [name, order] of [['characters.json', byRarity], ['tidemarks.json', byRarity], ['stages.json', byId]]) {
    const list = read(name);
    const byPath = new Map(list.map((entry) => [entry.path, entry]));
    const seen = new Set();
    for (let entry = list.slice().sort(order)[0]; entry; entry = byPath.get(neighbours(list, entry.id, order).next?.path)) {
      assert.ok(!seen.has(entry.id), `${name}: ${entry.id} comes up twice`);
      seen.add(entry.id);
    }
    assert.equal(seen.size, list.length, name);
  }
});

test('the counter ticket gives the place in the same order as the links', () => {
  const list = [
    { id: 1, rareLevel: 3 },
    { id: 2, rareLevel: 5 },
    { id: 3, rareLevel: 5 }
  ];
  assert.deepEqual([3, 2, 1].map((id) => placeOf(list, id, byRarity)), [1, 2, 3].map((at) => ({ at, of: 3 })));
  assert.equal(placeOf(list, 9, byRarity), null);
  assert.deepEqual(placeOf(list, 2), { at: 2, of: 3 }, 'a list in its own order needs no sorting');
});
