import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { plainQuotes, plainText } from '../scripts/lib/localized.ts';
import { cvPinyin, localized } from '../scripts/lib/textmap.ts';
import { rewrittenTexts } from './support/tables.mjs';

const ROOT = process.cwd();
const read = (file) => JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));

/** The built files; split/ holds the same records once more (see data.test.mjs). */
const builtFiles = () => fs.readdirSync(path.join(ROOT, 'data', 'normalized')).filter((name) => name.endsWith('.json'));
const localization = read('data/normalized/localization.json');
const meta = read('data/normalized/meta.json');
const shipped = read('data/source/StringCn_zh-Hans.textmap.json');
const later = Object.fromEntries(Object.entries(read('data/archive-overlay/game-texts.json').texts).map(([key, text]) => [key, text.zh]));
const zh = { ...shipped, ...later };

const vi = localization.vi;
const sources = localization.viSources;
const stats = meta.localization.vi;
const HAN = /\p{Script=Han}/u;

test('Crowdin remains the primary direct translation source', async () => {
  assert.ok(stats.sourceCounts.crowdin >= 1164, `Crowdin direct keys: ${stats.sourceCounts.crowdin}`);
  assert.ok(stats.crowdinUsableKeys >= 1164, `Crowdin usable keys: ${stats.crowdinUsableKeys}`);
  assert.equal(stats.conflicts, 4);
  // The XLIFF is a pinned source older than the 2026-12-28 text map, so its source now differs
  // from the map for every text the refresh changed; the archive overlay no longer rewrites
  // any of them (the source is newer than the archive). The mismatch count is therefore
  // checked against the loader on the current files instead of a list of known rewrites.
  const { loadXliff } = await import('../scripts/lib/xliff.ts');
  const xliff = loadXliff(path.join(ROOT, 'data/source/Thủy Triều Đỏ_ ZeroERA_vi.xliff'), new Map(Object.entries(shipped)));
  // The one text the build rewrites itself (scripts/lib/texts.ts) and the XLIFF has is the only
  // extra mismatch: UI.HeroWarehouse.Synergy.SkillChanged (共鸣 → 重构).
  assert.equal(stats.sourceMismatches, xliff.stats.sourceMismatches + 1);
  assert.ok(stats.sourceMismatches > 0);
});

test('exact-reuse and legacy layers are additive, not overwriting Crowdin', () => {
  // The reuse layer only fills gaps left by the direct Crowdin export; a complete
  // export legitimately leaves it at zero, while the additive layers below must
  // still reconcile exactly with the usable keys.
  assert.ok(stats.sourceCounts['legacy-dist-v30'] > 0);
  const layered = ['repository', 'crowdin', 'reuse-crowdin', 'legacy-dist-v30', 'reuse-legacy']
    .reduce((sum, source) => sum + (stats.sourceCounts[source] ?? 0), 0);
  assert.equal(stats.usableKeys, layered);
  assert.equal(Object.keys(vi).length, stats.usableKeys);
  assert.equal(stats.missingKeys, Object.keys(zh).length - stats.usableKeys);
});

test('every translated key has a known provenance source', () => {
  const allowed = new Set(['repository', 'crowdin', 'reuse-crowdin', 'legacy-dist-v30', 'reuse-legacy']);
  assert.equal(Object.keys(sources).length, Object.keys(vi).length);
  for (const [key, source] of Object.entries(sources)) {
    assert.ok(allowed.has(source), `unknown translation source ${source} for ${key}`);
    assert.ok(Object.hasOwn(vi, key), `source without translation for ${key}`);
    assert.ok(String(vi[key]).trim().length > 0, `empty translation for ${key}`);
  }
});

test('the texts translated in this repository fit the text the game has now', () => {
  const entries = Object.entries(rewrittenTexts);
  assert.ok(entries.length > 700, `${entries.length} texts`);
  assert.equal(stats.sourceCounts.repository, entries.length, 'an entry whose Chinese is out of date is left out of the build');
  const slots = (text) => [...new Set(text.match(/\{[^{}]+\}/g) ?? [])].sort();
  // Narration speaks to the player (docs/TRANSLATION_POLICY.md): "bạn" or "you" stands for the name.
  const spokenTo = { vi: /(?<!\p{L})bạn(?!\p{L})/iu, en: /\byou(?:r|rs)?\b/i };
  const expected = (text, locale) => slots(text.zh).filter((slot) => slot !== '{领航者}' || !spokenTo[locale].test(text[locale]));
  // Digits only: "2.5" is "2,5" in Vietnamese, and "10000" may be "10,000".
  const numbers = (text) => (text.replace(/\{[^{}]+\}/g, ' ').match(/\d+(?:[.,]\d+)*%?/g) ?? []).map((n) => n.replace(/[.,]/g, '')).sort();
  for (const [key, text] of entries) {
    for (const locale of ['vi', 'en']) {
      assert.ok(text[locale]?.trim(), `${key} has no ${locale}`);
      assert.doesNotMatch(text[locale], /[\p{Script=Han}「」『』]/u, `${key} ${locale}`);
      assert.deepEqual(slots(text[locale]), expected(text, locale), `${key} ${locale}`);
      // Each percentage of the Chinese is in the translation.
      const have = numbers(text[locale]);
      for (const n of numbers(text.zh).filter((n) => n.endsWith('%'))) assert.ok(have.includes(n), `${key} ${locale}: ${n} of "${text.zh.slice(0, 60)}"`);
    }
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
  for (const file of builtFiles()) {
    const left = fs.readFileSync(path.join(ROOT, 'data', 'normalized', file), 'utf8').match(/"(vi|en)":\s*"[^"]*(Yongzhou|Lưu Phong)/);
    assert.equal(left?.[0], undefined, file);
  }
  assert.equal(vi['Heroname.3007'], 'Oday');
  assert.equal(vi['Heroname.4004'], 'Liufeng');
});

test('every name and text of a recipe, item, stage, reward and enemy is in all three languages', () => {
  const missing = [];
  const check = (value, where) => {
    if (!value?.zh) missing.push(`${where}: no name`);
    else if (HAN.test(value.zh) && !(value.vi && value.en)) missing.push(`${where}: ${value.zh}`);
  };
  const optional = (value, where) => value?.zh && check(value, where);
  const normalized = (file) => read(`data/normalized/${file}`);
  for (const recipe of normalized('recipes.json')) {
    check(recipe.name, `recipe ${recipe.id}`);
    optional(recipe.description, `recipe ${recipe.id}`);
    for (const reward of [...recipe.costs, ...recipe.rewards]) check(reward.name, `recipe ${recipe.id} reward`);
  }
  for (const item of normalized('items.json')) {
    check(item.name, `item ${item.key}`);
    optional(item.description, `item ${item.key}`);
  }
  for (const stage of normalized('stages.json')) {
    check(stage.name, `stage ${stage.id}`);
    check(stage.chapter.name, `chapter of stage ${stage.id}`);
    optional(stage.description, `stage ${stage.id}`);
    for (const reward of [...stage.rewards.first, ...stage.rewards.repeat]) check(reward.name, `stage ${stage.id} reward`);
  }
  for (const enemy of normalized('enemies.json')) {
    check(enemy.name, `enemy ${enemy.id}`);
    for (const reward of enemy.drops) check(reward.name, `enemy ${enemy.id} drop`);
  }
  assert.deepEqual(missing, []);
});

test('story text that ships as literal Chinese is translated', () => {
  const missing = new Set();
  const walk = (value) => {
    if (!value || typeof value !== 'object') return;
    if ('zh' in value && ('vi' in value || 'translations' in value)) {
      const text = value.vi ?? value.translations?.vi;
      if (value.zh && HAN.test(value.zh) && (!text || HAN.test(text))) missing.add(value.zh);
      return;
    }
    for (const [key, child] of Object.entries(value)) if (key !== 'raw') walk(child);
  };
  for (const entry of read('data/normalized/story.json')) walk(entry);
  assert.deepEqual([...missing], []);
});

test('Vietnamese and English texts use straight quotation marks', () => {
  for (const [text, expected] of [
    ['「Vâng」', '"Vâng"'],
    ['phần 1 của「Bí Cảnh Vực Thẳm」với', 'phần 1 của "Bí Cảnh Vực Thẳm" với'],
    ['xoa đầu Anthony,「Đợi đã」', 'xoa đầu Anthony, "Đợi đã"'],
    ['「Đây là 『Tai Biến』?!」', '"Đây là \'Tai Biến\'?!"'],
    ['「『Luật Lưu Đày』 viết rõ.」\n——「Luật」', '"\'Luật Lưu Đày\' viết rõ."\n——"Luật"'],
    ['tiền thân 『Hải Đăng』', 'tiền thân "Hải Đăng"'],
    ['「A」「B」', '"A" "B"'],
    ['"After『Basic Magic』, read this one."', '"After \'Basic Magic\', read this one."'],
    ['"Mind the『beasts』- they bite."', '"Mind the \'beasts\' - they bite."'],
    ['"Zero"(formerly『Lighthouse』) was founded', '"Zero"(formerly "Lighthouse") was founded'],
    ['"Yes."\nThe『beasts』left', '"Yes."\nThe "beasts" left'],
    ['một tiếng “tinh” giòn tan', 'một tiếng "tinh" giòn tan'],
    ['about this“trial” - a newcomer', 'about this "trial" - a newcomer'],
    ['Nhấn «Gọi Sớm» để', 'Nhấn "Gọi Sớm" để'],
    ['「bằng cậu」— Này!', '"bằng cậu" — Này!'],
    ['không có dấu', 'không có dấu'],
    [null, null]
  ]) assert.equal(plainQuotes(text), expected);

  const left = [];
  const walk = (value, where) => {
    if (!value || typeof value !== 'object') return;
    if ('zh' in value) for (const text of [value.vi, value.en, value.translations?.vi, value.translations?.en]) if (/[「」『』“”«»]/.test(text ?? '')) left.push(`${where}: ${text.slice(0, 60)}`);
    for (const child of Object.values(value)) walk(child, where);
  };
  for (const name of builtFiles()) walk(read(`data/normalized/${name}`), name);
  assert.deepEqual(left, []);
  for (const locale of ['vi', 'en']) assert.doesNotMatch(fs.readFileSync(path.join(ROOT, `src/lib/messages/${locale}.ts`), 'utf8'), /[「」『』“”«»]/);
  assert.doesNotMatch(fs.readFileSync(path.join(ROOT, 'src/lib/messages/ja.ts'), 'utf8'), /[“”‘’«»]/);
});

test('translations use the punctuation of their own language', () => {
  for (const [text, locale, expected] of [
    ['Activity Time：Permanent Mission', 'en', 'Activity Time: Permanent Mission'],
    ['Cửa、mở。', 'vi', 'Cửa, mở.'],
    ['Mở lúc 12：30，nhé', 'vi', 'Mở lúc 12:30, nhé'],
    ['gồm cả【Tứ Đại Gia】Liên Chúng', 'vi', 'gồm cả [Tứ Đại Gia] Liên Chúng'],
    ['——《Thần Sáng Ký》 Chương mở đầu', 'vi', '— "Thần Sáng Ký" Chương mở đầu'],
    ['trong máy gắp thú——đúng', 'vi', 'trong máy gắp thú — đúng'],
    ['Watch this——how about it', 'en', 'Watch this—how about it'],
    ['"Hơn nữa——" Tiền bối nhìn quanh', 'vi', '"Hơn nữa—" Tiền bối nhìn quanh'],
    ['Món đặc trưng là ——"Món ngon"', 'vi', 'Món đặc trưng là — "Món ngon"'],
    ['"After『Basic Magic』, read this one. They\'re『people』and more."', 'en', '"After \'Basic Magic\', read this one. They\'re \'people\' and more."'],
    ['(formerly『Lighthouse』)', 'en', '(formerly "Lighthouse")'],
    ['Meo——! ————————^^', 'vi', 'Meo—! ————————^^'],
    ['Ừm…… để xem', 'vi', 'Ừm… để xem'],
    ['Heh - so "he" - that one - wins', 'en', 'Heh—so "he"—that one—wins'],
    ['this is KPW-3 - the Legion...', 'en', 'this is KPW-3—the Legion…'],
    ['Hử - thật sao', 'vi', 'Hử — thật sao'],
    ['ZE1.07.25 - humanity', 'en', 'ZE1.07.25 - humanity'],
    ['Settings — Repeat one', 'en', 'Settings—Repeat one'],
    ['But the Stele Array -', 'en', 'But the Stele Array—'],
    ['Beep -\nLook at the camera -', 'en', 'Beep—\nLook at the camera—'],
    ['trong 4.5 giây (99.8%), bản 0.7', 'vi', 'trong 4,5 giây (99,8%), bản 0.7'],
    ['for 4.5 seconds (99.8%)', 'en', 'for 4.5 seconds (99.8%)']
  ]) assert.equal(plainText(text, locale), expected);
  const marks = /[「」『』【】《》，、。；：！？（）＋％]/;
  for (const file of ['characters', 'tidemarks', 'items', 'stages', 'story', 'systems', 'search-index']) {
    (function walk(value) {
      if (!value || typeof value !== 'object') return;
      // The names of the voice actors stay Chinese in Vietnamese.
      if ('zh' in value) for (const locale of ['vi', 'en']) if (value[locale] && value[locale] !== value.zh) assert.doesNotMatch(value[locale], marks, `${file} ${locale}`);
      Object.values(value).forEach(walk);
    })(read(`data/normalized/${file}.json`));
  }
});

test('notes the designers left in the texts are not part of them', () => {
  const zhMap = new Map([['a', '（待策划填写）'], ['b', '第一道关口。（占位）'], ['c', '（小声）好的（待机）'], ['d', '待补']]);
  const viMap = new Map([['a', '(Đang cập nhật)'], ['b', 'Ải thứ 1. (Tạm thời)'], ['c', '(Nói nhỏ) Được (chờ)']]);
  const texts = (key) => { const { zh, vi } = localized(key, zhMap, viMap); return [zh, vi]; };
  assert.deepEqual(texts('a'), [null, null]);
  assert.deepEqual(texts('b'), ['第一道关口。', 'Ải thứ 1.']);
  assert.deepEqual(texts('c'), ['（小声）好的（待机）', '(Nói nhỏ) Được (chờ)']);
  assert.deepEqual(texts('d'), [null, null]);
  assert.equal(cvPinyin('a', zhMap), null);
});
