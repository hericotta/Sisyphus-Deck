import assert from 'node:assert/strict';
import fs from 'node:fs';
import { register } from 'node:module';
import test from 'node:test';

register('./ts-extension-hook.mjs', import.meta.url);
await import('../src/lib/server/messages.ts');
const { getSearchDocs, search } = await import('../src/lib/server/data.ts');
const { SEARCH_TYPE_ICON } = await import('../src/lib/search-types.ts');
const { typeLabel } = await import('../src/lib/format.ts');

const LOCALES = ['zh', 'vi', 'en', 'ja', 'ru'];
const docs = getSearchDocs();
const ofType = (type) => docs.filter((doc) => doc.type === type);

test('every kind of result has an icon and a name in each language', () => {
  for (const type of new Set(docs.map((doc) => doc.type))) {
    assert.ok(type === 'page' || SEARCH_TYPE_ICON[type], `${type} has no icon`);
    for (const locale of LOCALES) assert.notEqual(typeLabel(locale, type), type, `${type} has no name in ${locale}`);
  }
});

test('the pages of the menu, the banners, cards, Abyss, achievements, missions and guides are found', () => {
  const systems = JSON.parse(fs.readFileSync('data/normalized/systems.json', 'utf8'));
  assert.equal(ofType('achievement').length, systems.achievements.flatMap((group) => group.entries).length);
  assert.equal(ofType('task').length, Object.values(systems.tasks).flat().length);
  for (const type of ['page', 'banner', 'card', 'abyss', 'guide']) assert.ok(ofType(type).length, `no ${type}`);
  assert.equal(search('gacha')[0].path, '/gacha', 'by the word of its address');
  assert.equal(search('Nhiệm vụ')[0].path, '/tasks');
  assert.equal(search('アチーブメント')[0].path, '/achievements');
  assert.equal(search('Hệ thống trang bị')[0].path, '/equipment/system', 'a page the sidebar does not list');
});

test('an entry that shares its page has an address of its own', () => {
  const shared = docs.filter((doc) => doc.path.includes('#')).map((doc) => doc.path);
  assert.ok(shared.length > 300);
  assert.equal(new Set(shared).size, shared.length, 'an address is used twice');
  for (const path of shared) assert.match(path, /^\/[a-z/-]+#[a-z0-9-]+$/i);
});

test('the sections taken off the site stay out of the search', () => {
  for (const { path } of docs) assert.doesNotMatch(path, /^\/(skills|audio|gallery)(\/|#|$)/);
});
