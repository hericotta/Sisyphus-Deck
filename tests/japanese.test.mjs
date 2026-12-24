import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { register } from 'node:module';
import { needsTranslation } from '../scripts/lib/repository-languages.ts';

register('./ts-extension-hook.mjs', import.meta.url);
const { default: ja } = await import('../src/lib/messages/ja.ts');
const { announcements, devlog } = await import('../src/lib/server/updates.ts');
const { parseReading, registerReadings, rubyParts } = await import('../src/lib/ruby.ts');

// The Japanese of the site is written in this repository: data/localization/ja, messages/ja.ts, updates.ts.
const read = (name) => JSON.parse(fs.readFileSync(path.join('data/localization/ja', name), 'utf8'));
const { texts } = read('texts.json');
const { scripts } = read('story-scripts.json');
const { readings } = read('readings.json');
const { readings: searchReadings } = read('search-readings.json');
const common = read('common-kanji.json');

const news = [];
const collect = (value) => {
  if (!value || typeof value !== 'object') return;
  if (typeof value.ja === 'string') news.push([value.zh, value.ja]);
  Object.values(value).forEach(collect);
};
collect([announcements, devlog]);

/** Every Japanese text: [where, Chinese or null, Japanese]. */
const all = [
  ...Object.entries(texts).map(([zh, text]) => [`texts "${zh.slice(0, 24)}"`, zh, text]),
  ...Object.entries(scripts).flatMap(([slug, lines]) => lines.map(([zh, text], index) => [`${slug} line ${index + 1}`, zh, text])),
  ...news.map(([zh, text]) => [`news "${zh.slice(0, 24)}"`, zh, text]),
  ...Object.entries(ja).map(([key, text]) => [key, null, text])
];
const HAN = /\p{Script=Han}/u;
const shown = (problems) => assert.deepEqual(problems.slice(0, 20), [], `${problems.length} problems`);

test('every Chinese text of the built data has its Japanese', () => {
  const missing = new Set();
  const seen = new Set();
  const visit = (value, file) => {
    if (!value || typeof value !== 'object' || seen.has(value)) return;
    seen.add(value);
    if (needsTranslation(value.zh) && ('vi' in value || 'en' in value) && !value.ja) missing.add(`${file}: ${value.zh.slice(0, 40)}`);
    for (const child of Object.values(value)) visit(child, file);
  };
  for (const file of fs.readdirSync('data/normalized').filter((name) => name.endsWith('.json'))) {
    visit(JSON.parse(fs.readFileSync(path.join('data/normalized', file), 'utf8')), file);
  }
  shown([...missing]);
});

test('Japanese texts are Japanese: characters, placeholders, no Chinese left', () => {
  // The characters of JIS X 0208, which hold every kanji Japanese print uses and no simplified form.
  const decoder = new TextDecoder('euc-jp');
  const jis = new Set();
  for (let row = 0xb0; row <= 0xf4; row += 1) {
    for (let cell = 0xa1; cell <= 0xfe; cell += 1) jis.add(decoder.decode(new Uint8Array([row, cell])));
  }
  const marks = (text) => [...text.matchAll(/\{[^}]*\}|<[^>]+>/g)].map((match) => match[0]);
  const problems = [];
  for (const [where, zh, text] of all) {
    if (!text.trim()) problems.push(`${where}: empty`);
    const foreign = [...text].filter((char) => HAN.test(char) && !'々〆〇'.includes(char) && !jis.has(char));
    if (foreign.length) problems.push(`${where}: ${foreign.join('')} is no Japanese character`);
    if (/["“”]/.test(text)) problems.push(`${where}: quotation marks other than 「」`);
    if (zh === null) continue;
    if (text === zh && [...zh].length > 8) problems.push(`${where}: still the Chinese text`);
    const extra = marks(text).filter((mark) => !marks(zh).includes(mark));
    // Narration speaks to the reader, so it may leave the player's name out.
    const missing = marks(zh).filter((mark) => !/player/i.test(mark) && !marks(text).includes(mark));
    if (extra.length || missing.length) problems.push(`${where}: placeholders differ (missing ${missing}, extra ${extra})`);
  }
  shown(problems);
});

// docs/JAPANESE.md, "Combat texts": the wording on the right is the one to use.
const COMBAT_WORDING = [
  [/味方全員/, '味方全体'],
  [/ただちに/, '即座に'],
  [/HPの割合/, 'HP割合'],
  [/ヘイト/, '現在の対象'],
  [/与えるダメージ/, '与ダメージ'],
  [/(?:自身|味方[^。、]*)が受けるダメージ|被ダメージ[^。]*軽減/, '被ダメージが…減少する'],
  [/アップ|増加させ/, '上昇'],
  [/秒間続く|秒間持続する/, 'N秒間持続。'],
  [/重複する|1層ごとに/, '累積する, 1層につき'],
  [/必殺技の(?:発動|終了)/, '必殺技発動時, 必殺技終了時'],
  [/以内にいる|以内の敵全体/, 'Nm以内の, Nm以内のすべての敵'],
  [/%分のHPを回復/, 'HPを…%分回復する'],
  [/を下回って/, 'HPがN%未満のとき'],
  [/[一二三四五](?:名|回連続|番目)/, 'arabic numerals']
];

test('skills, talents, Tidemarks, enemies and buffs say the same thing in the same words', () => {
  const built = (name) => JSON.parse(fs.readFileSync(path.join('data/normalized', name), 'utf8'));
  const combat = [
    ...built('skills.json').map((skill) => skill.description),
    ...built('characters.json').flatMap((character) => (character.talents ?? []).map((talent) => talent.description)),
    ...built('tidemarks.json').flatMap((card) => [...(card.equipDesc ?? []).map((row) => row.value), ...(card.talents ?? []).map((talent) => talent.description)]),
    ...built('enemies.json').flatMap((enemy) => (enemy.skills ?? []).map((skill) => skill.description)),
    ...built('buffs.json').map((buff) => buff.description)
  ].filter((text) => text?.ja);
  assert.ok(combat.length > 500, `${combat.length} combat texts`);
  const problems = new Set();
  for (const { ja: text } of combat) {
    for (const [wrong, right] of COMBAT_WORDING) if (wrong.test(text)) problems.add(`"${text.match(wrong)[0]}" instead of ${right}: ${text.slice(0, 60)}`);
    if (!text.includes('{0}') && !text.endsWith('。')) problems.add(`no full stop: ${text.slice(-30)}`);
  }
  shown([...problems]);
});

test('readings are hiragana above kanji, one entry a word', () => {
  const problems = [];
  for (const list of [readings, searchReadings]) {
    const words = new Set();
    for (const entry of list) {
      const { word, parts } = parseReading(entry);
      if (words.has(word)) problems.push(`${entry}: twice in the list`);
      words.add(word);
      if (/[《》｜]/.test(word)) problems.push(`${entry}: a reading without its kanji`);
      for (const { text, reading } of parts) {
        if (reading !== null && !/^[ぁ-ゖー]+$/.test(reading)) problems.push(`${entry}: ${text} read as ${reading}`);
      }
    }
  }
  // Furigana says what is shown; the list of the search adds to it and never repeats it.
  const both = searchReadings.filter((entry) => readings.includes(entry));
  if (both.length) problems.push(`in both lists: ${both.slice(0, 5)}`);
  shown(problems);
});

test('every difficult kanji of the Japanese texts has a reading', () => {
  const byFirst = Map.groupBy(readings.map((entry) => parseReading(entry).word), (word) => word[0]);
  for (const list of byFirst.values()) list.sort((a, b) => b.length - a.length);
  const everyday = new Set(common.kanji);
  const plain = [...common.words].sort((a, b) => b.length - a.length);
  const problems = [];
  for (const [where, , text] of all) {
    for (let at = 0; at < text.length; ) {
      const word = byFirst.get(text[at])?.find((candidate) => text.startsWith(candidate, at)) ?? plain.find((candidate) => text.startsWith(candidate, at));
      if (!word && HAN.test(text[at]) && text[at] !== '々' && !everyday.has(text[at])) {
        problems.push(`${where}: ${text[at]} in …${text.slice(Math.max(0, at - 6), at + 7)}…`);
      }
      at += word?.length ?? 1;
    }
  }
  shown(problems);
});

test('a text is shown with its readings, the first of a word only', () => {
  registerReadings(['汐痕《せきこん》', '痕《あと》', '微睡《まどろ》む', '赤《あか》い', '赤潮《あかしお》']);
  assert.deepEqual(rubyParts('汐痕と痕、また汐痕'), [
    { text: '汐痕', reading: 'せきこん' },
    { text: 'と', reading: null },
    { text: '痕', reading: 'あと' },
    { text: '、また汐痕', reading: null }
  ]);
  assert.deepEqual(rubyParts('微睡む\n微睡む')?.filter((part) => part.reading).length, 2);
  assert.equal(rubyParts('赤潮')?.[0].reading, 'あかしお');
  assert.equal(rubyParts('ここには何もない'), null);
  // "｜" tells where the word starts when a kanji stands before it
  registerReadings(['敵｜襲来《しゅうらい》']);
  assert.deepEqual(rubyParts('強敵襲来！'), [
    { text: '強敵', reading: null },
    { text: '襲来', reading: 'しゅうらい' },
    { text: '！', reading: null }
  ]);
});
