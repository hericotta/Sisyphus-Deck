import assert from 'node:assert/strict';
import { register } from 'node:module';
import test from 'node:test';

register('./ts-extension-hook.mjs', import.meta.url);
const { nameIndex, suggest } = await import('../src/lib/suggest.ts');
const { getSearchIndex, search } = await import('../src/lib/server/data.ts');

const index = nameIndex(
  [
    ['item', '/items/1', 'Ảnh của Zero', ['零的照片'], 'icons/a.webp'],
    ['story', '/story/a', 'Lời chào', [], 0],
    ['story', '/story/b', 'Lời chào', [], 0],
    ['character', '/characters/5001', 'Zero', ['零'], 'roles/zero.webp'],
    ['character', '/characters/3006', 'Đại Bàng', ['Eagle'], 0]
  ],
  'https://r2.example'
);
const paths = (query, limit = 8) => suggest(index, query, limit).map((entry) => entry.path);

test('the closest name comes first', () => {
  assert.deepEqual(paths('zero'), ['/characters/5001', '/items/1']);
  assert.deepEqual(paths('ze', 1), ['/characters/5001']);
});

test('accents, case and the language of the name do not matter', () => {
  assert.deepEqual(paths('DAI bang'), ['/characters/3006']);
  assert.deepEqual(paths('eagle'), ['/characters/3006']);
  assert.deepEqual(paths('零'), ['/characters/5001', '/items/1']);
});

test('every word has to occur; nothing typed finds nothing', () => {
  assert.deepEqual(paths('zero eagle'), []);
  assert.deepEqual(paths('  '), []);
});

test('entries that look the same are listed once', () => {
  assert.deepEqual(paths('loi chao'), ['/story/a']);
});

test('pictures get their address back', () => {
  assert.equal(suggest(index, 'zero', 1)[0].icon, 'https://r2.example/roles/zero.webp');
  assert.equal(suggest(index, 'eagle', 1)[0].icon, null);
});

test('the search page puts each character first for its own name', () => {
  for (const doc of getSearchIndex().filter((entry) => entry.type === 'character')) {
    assert.equal(search(doc.name.en)[0].type, 'character', doc.name.en);
  }
});
