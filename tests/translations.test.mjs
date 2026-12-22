import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const read = (file) => JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));

const localization = read('data/normalized/localization.json');
const meta = read('data/normalized/meta.json');
const zh = read('data/source/StringCn_zh-Hans.textmap.json');

const vi = localization.vi;
const sources = localization.viSources;
const stats = meta.localization.vi;

test('Crowdin remains the primary direct translation source', () => {
  assert.ok(stats.sourceCounts.crowdin >= 1164, `Crowdin direct keys: ${stats.sourceCounts.crowdin}`);
  assert.ok(stats.crowdinUsableKeys >= 1164, `Crowdin usable keys: ${stats.crowdinUsableKeys}`);
  assert.equal(stats.conflicts, 4);
  // 4 upstream mismatches, the 13 names renamed to their beta wording (BETA_ZH_NAMES)
  // and the 39 共鸣 → 重构 strings (BETA_RECONSTRUCTION_KEYS).
  assert.equal(stats.sourceMismatches, 56);
});

test('exact-reuse and legacy layers are additive, not overwriting Crowdin', () => {
  // The reuse layer only fills gaps left by the direct Crowdin export; a complete
  // export legitimately leaves it at zero, while the additive layers below must
  // still reconcile exactly with the usable keys.
  assert.ok(stats.sourceCounts['legacy-dist-v30'] > 0);
  const layered = ['crowdin', 'reuse-crowdin', 'legacy-dist-v30', 'reuse-legacy']
    .reduce((sum, source) => sum + (stats.sourceCounts[source] ?? 0), 0);
  assert.equal(stats.usableKeys, layered);
  assert.equal(Object.keys(vi).length, stats.usableKeys);
  assert.equal(stats.missingKeys, Object.keys(zh).length - stats.usableKeys);
});

test('every translated key has a known provenance source', () => {
  const allowed = new Set(['crowdin', 'reuse-crowdin', 'legacy-dist-v30', 'reuse-legacy']);
  assert.equal(Object.keys(sources).length, Object.keys(vi).length);
  for (const [key, source] of Object.entries(sources)) {
    assert.ok(allowed.has(source), `unknown translation source ${source} for ${key}`);
    assert.ok(Object.hasOwn(vi, key), `source without translation for ${key}`);
    assert.ok(String(vi[key]).trim().length > 0, `empty translation for ${key}`);
  }
});

test('untranslated text is not replaced with a copy of Chinese', () => {
  for (const [key, target] of Object.entries(vi)) {
    assert.notEqual(target, zh[key], `untranslated Chinese was stored as VI for ${key}`);
  }
});

test('documented VI name corrections replace non-canonical hero names', () => {
  assert.equal(
    localization.corrections.total,
    Object.values(localization.corrections.byPair).reduce((sum, count) => sum + count, 0)
  );
  assert.equal(localization.corrections.total > 0, true);
  assert.deepEqual(
    Object.keys(localization.corrections.byPair).sort(),
    ['万景墨 → Vạn Cảnh Đình', '闫么么 → Diêm Yêu Yêu', '魔暗 → Lộc Âm'].sort()
  );
  assert.equal(vi['CV.3005'], 'Vạn Cảnh Đình');
  assert.equal(vi['CV.5004'], 'Diêm Yêu Yêu');
  assert.equal(vi['CV.5005'], 'Lộc Âm');
  // Old readings of two heroes' names, in the text of any generated file (the item list once had them).
  for (const file of fs.readdirSync(path.join(ROOT, 'data', 'normalized'))) {
    const left = fs.readFileSync(path.join(ROOT, 'data', 'normalized', file), 'utf8').match(/"(vi|en)":\s*"[^"]*(Yongzhou|Lưu Phong)/);
    assert.equal(left?.[0], undefined, file);
  }
  assert.equal(vi['Heroname.3007'], 'Oday');
  assert.equal(vi['Heroname.4004'], 'Liufeng');
});
