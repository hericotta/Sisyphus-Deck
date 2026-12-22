import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { register } from 'node:module';

register('./ts-extension-hook.mjs', import.meta.url);

const { forLocale } = await import('../src/lib/server/locale-projection.ts');

test('page payloads carry one language and none of the internal fields', () => {
  const name = { key: 'Heroname.1', zh: '零', vi: 'Zero', en: 'Zero', translations: { vi: 'Zero', en: 'Zero' }, viSource: 'crowdin' };
  const row = { id: 1, name, raw: { Comment: 'note' }, provenance: { sourceTable: 'Hero' }, comment: 'note', talents: [{ Type: 1, Comment: 'note', name }] };
  const slim = { key: 'Heroname.1', zh: '零', translations: { vi: 'Zero' } };
  assert.deepEqual(forLocale(row, 'vi'), { id: 1, name: slim, talents: [{ Type: 1, name: slim }] });
});

test('the search index holds no developer comments', () => {
  const docs = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'normalized', 'search-index.json'), 'utf8'));
  const internal = /待写|飞书|照抄/;
  assert.deepEqual(docs.filter((doc) => internal.test(doc.text)).map((doc) => doc.key), []);
  for (const doc of docs) assert.ok(doc.name.zh || doc.snippet, `${doc.key} has nothing to show`);
});

test('no runtime placeholder of the game text is left for the reader', () => {
  const read = (name) => JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'normalized', name), 'utf8'));
  const visible = [
    ...read('story.json').map(({ titleValue, textValue, lines }) => ({ titleValue, textValue, lines })),
    ...read('items.json').map(({ name, description }) => ({ name, description })),
    ...read('source-items.json').map(({ names, description }) => ({ names, description })),
    ...read('systems.json').phone.items,
    ...read('search-index.json')
  ];
  const left = visible.filter((row) => /\{(0|player)\}/i.test(JSON.stringify(row)));
  assert.deepEqual(left.slice(0, 3), []);
});
