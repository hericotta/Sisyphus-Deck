import assert from 'node:assert/strict';
import fs from 'node:fs';
import { register } from 'node:module';
import test from 'node:test';

register('./ts-extension-hook.mjs', import.meta.url);
const { nameIndex, suggest } = await import('../src/lib/suggest.ts');
await import('../src/lib/server/messages.ts');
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

test('words count from their beginning, and side by side before apart', () => {
  const found = search('tương ớt');
  assert.ok(found.length > 5);
  const asTyped = found.map((doc) => JSON.stringify(doc.text).toLowerCase().includes('tương ớt'));
  assert.deepEqual(asTyped, [...asTyped].sort((a, b) => Number(b) - Number(a)), 'the phrase as typed comes first');
  assert.ok(asTyped[0]);
  // "ot" alone is not found inside "một" or "lượt".
  for (const doc of search('ot')) assert.match(JSON.stringify([doc.name, doc.alias, doc.text]).normalize('NFD').replace(/\p{M}/gu, ''), /(^|[^\p{L}\p{N}])ot|"[^"]*ot[^"]*"/iu);
});

test('a story is found by any of its lines, in each language', () => {
  const story = JSON.parse(fs.readFileSync('data/normalized/story.json', 'utf8'));
  // The last long line of the longest scripts.
  const longest = story.filter((entry) => entry.script).sort((a, b) => b.lines.length - a.lines.length).slice(0, 10);
  for (const entry of longest) {
    const line = entry.lines.findLast(({ textValue }) => textValue?.vi?.length > 40 && textValue.en?.length > 40);
    for (const locale of ['zh', 'vi', 'en', 'ja', 'ru']) {
      assert.ok(search(line.textValue[locale]).some((doc) => doc.path === entry.path), `${entry.path} by its ${locale} line`);
    }
  }
});

test('Japanese names are found by their reading, on the search page every one of them', async () => {
  const { registerReadings, registerSearchReadings, spokenParts } = await import('../src/lib/ruby.ts');
  const list = (name) => JSON.parse(fs.readFileSync(`data/localization/ja/${name}.json`, 'utf8')).readings;
  registerReadings(list('readings'));
  registerSearchReadings(list('search-readings'));

  const japanese = nameIndex([['tidemark', '/tidemarks', '汐痕', ['汐痕'], 0], ['item', '/items/2', '魔法の本', [], 0], ['item', '/items/3', 'ゼロの写真', [], 0]], 'https://r2.example');
  const found = (query) => suggest(japanese, query, 8).map((entry) => entry.path);
  assert.deepEqual(found('せきこん'), ['/tidemarks']);
  assert.deepEqual(found('まほうのほん'), ['/items/2']);
  assert.deepEqual(found('ぜろのしゃ'), ['/items/3']);

  const problems = [];
  for (const doc of getSearchIndex()) {
    const name = doc.name.ja;
    if (!name || name.length > 40 || !/\p{Script=Han}/u.test(name)) continue;
    const reading = spokenParts(name).map((part) => part.reading ?? part.text).join('');
    if (/\p{Script=Han}/u.test(reading)) problems.push(`${name}: ${reading}`);
    else if (!search(reading).includes(doc)) problems.push(`${name} is not found by ${reading}`);
  }
  assert.deepEqual(problems.slice(0, 20), [], `${problems.length} problems`);
  assert.equal(search('せきこん')[0].name.ja.includes('汐痕'), true);
});
