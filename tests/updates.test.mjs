import assert from 'node:assert/strict';
import test from 'node:test';
import { register } from 'node:module';

register('./ts-extension-hook.mjs', import.meta.url);

const { announcements, devlog, latestUpdates } = await import('../src/lib/server/updates.ts');
const { CONTACTS } = await import('../src/lib/contact.ts');
const CJK = /[\u3400-\u9fff\uff00-\uffef\u3000-\u303f]/;

for (const [name, entries] of Object.entries({ announcements, devlog })) {
  test(`${name}: newest first, complete in every language`, () => {
    assert.ok(entries.length);
    assert.equal(new Set(entries.map((entry) => entry.id)).size, entries.length, 'an id is used twice');
    assert.deepEqual(entries.map((entry) => entry.date), entries.map((entry) => entry.date).sort().reverse(), 'not newest first');
    for (const { id, date, title, text = [], points = [], link, theme, contact } of entries) {
      assert.match(id, /^[a-z][a-z0-9-]*$/);
      assert.equal(new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10), date, `${id}: no such day`);
      assert.ok(text.length + points.length, `${id} says nothing`);
      if (theme) assert.equal(name, 'announcements', `${id}: only an announcement has a window to decorate`);
      if (contact) assert.equal(name, 'announcements', `${id}: only an announcement asks for messages`);
      if (link) assert.match(link.href, /^\/[\w?=&#/-]*$/, `${id} leads off the site`);
      for (const words of [title, ...text, ...points, ...(link ? [link.label] : [])]) {
        for (const locale of ['vi', 'en', 'zh', 'ja', 'ru']) assert.ok(words[locale]?.trim(), `${id} lacks a text in ${locale}`);
        for (const locale of ['vi', 'en']) {
          assert.doesNotMatch(words[locale], CJK, `${id}: Chinese in ${locale}`);
          assert.doesNotMatch(words[locale], /[“”‘’]/, `${id}: ${locale} uses straight quotation marks`);
        }
        assert.match(words.ja, /[\u3041-\u30ff]/, `${id}: the Japanese has no kana`);
      }
    }
  });
}

test('the home page gets the newest of each', () => {
  assert.deepEqual(latestUpdates().map(({ kind, id }) => [kind, id]), [
    ['announcements', announcements[0].id],
    ['devlog', devlog[0].id]
  ]);
});

test('an announcement that names a contact names all of them, in every language', () => {
  const names = CONTACTS.map(({ name }) => name);
  let found = 0;
  for (const { id, text = [], points = [] } of announcements) {
    for (const words of [...text, ...points]) {
      for (const [locale, said] of Object.entries(words)) {
        const named = names.filter((name) => said.includes(name));
        if (named.length) assert.deepEqual(named, names, `${id}: a contact is missing in ${locale}`);
        found += named.length;
      }
    }
  }
  assert.ok(found > 0, 'no announcement names a contact');
});
