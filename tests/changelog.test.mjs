import assert from 'node:assert/strict';
import test from 'node:test';
import { register } from 'node:module';

register('./ts-extension-hook.mjs', import.meta.url);

const { dataChangelog } = await import('../src/lib/server/data-changelog.ts');
const CJK = /[\u3400-\u9fff\uff00-\uffef\u3000-\u303f]/;
const SECTION_KEYS = new Set(['textmaps', 'game-tables', 'assets', 'deep-recovered', 'raw-apk', 'other']);

test('changelog: newest first, complete in every language, numbers sane', () => {
  assert.ok(dataChangelog.length);
  assert.equal(new Set(dataChangelog.map((entry) => entry.id)).size, dataChangelog.length, 'an id is used twice');
  assert.deepEqual(
    dataChangelog.map((entry) => entry.date),
    dataChangelog.map((entry) => entry.date).sort().reverse(),
    'not newest first'
  );
  for (const { id, date, version, build, title, summary, notes = [], sections, source } of dataChangelog) {
    assert.match(id, /^[a-z][a-z0-9-]*$/);
    assert.equal(new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10), date, `${id}: no such day`);
    assert.match(version, /^\d+\.\d+\.\d+$/, `${id}: bad version`);
    if (build) assert.match(build, /^[a-z0-9-]+$/, `${id}: bad build`);
    assert.ok(source.trim(), `${id}: the numbers name no source`);
    for (const words of [title, summary, ...notes]) {
      for (const locale of ['vi', 'en', 'zh', 'ja', 'ru']) assert.ok(words[locale]?.trim(), `${id} lacks a text in ${locale}`);
      for (const locale of ['vi', 'en']) {
        assert.doesNotMatch(words[locale], CJK, `${id}: Chinese in ${locale}`);
        assert.doesNotMatch(words[locale], /[“”‘’]/, `${id}: ${locale} uses curly quotation marks`);
      }
      assert.match(words.ja, /[\u3041-\u30ff]/, `${id}: the Japanese has no kana`);
    }
    assert.equal(new Set(sections.map((section) => section.key)).size, sections.length, `${id}: a section is used twice`);
    for (const { key, files, bytes, examples = [] } of sections) {
      assert.ok(SECTION_KEYS.has(key), `${id}: unknown section ${key}`);
      assert.ok(Number.isInteger(files) && files > 0, `${id}/${key}: bad file count`);
      assert.ok(Number.isInteger(bytes) && bytes > 0, `${id}/${key}: bad size`);
      for (const { path, size } of examples) {
        assert.ok(path.trim() && !path.startsWith('/'), `${id}/${key}: bad example path`);
        assert.ok(Number.isInteger(size) && size > 0, `${id}/${key}: bad example size`);
      }
    }
  }
});
