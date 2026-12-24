import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { register } from 'node:module';
import { needsTranslation } from '../scripts/lib/repository-languages.ts';

register('./ts-extension-hook.mjs', import.meta.url);
const { default: ru } = await import('../src/lib/messages/ru.ts');
const { announcements, devlog } = await import('../src/lib/server/updates.ts');
const { playerMentions } = await import('../src/lib/player-name.ts');
const { registerMessages, tf } = await import('../src/lib/i18n.ts');

// The Russian of the site is written in this repository: data/localization/ru, messages/ru.ts, updates.ts.
const read = (name) => JSON.parse(fs.readFileSync(path.join('data/localization/ru', name), 'utf8'));
const { texts } = read('texts.json');
const { scripts } = read('story-scripts.json');

const news = [];
const collect = (value) => {
  if (!value || typeof value !== 'object') return;
  if (typeof value.ru === 'string') news.push([value.zh, value.ru]);
  Object.values(value).forEach(collect);
};
collect([announcements, devlog]);

/** Every Russian text: [where, Chinese or null, Russian]. */
const all = [
  ...Object.entries(texts).map(([zh, text]) => [`texts "${zh.slice(0, 24)}"`, zh, text]),
  ...Object.entries(scripts).flatMap(([slug, lines]) => lines.map(([zh, text], index) => [`${slug} line ${index + 1}`, zh, text])),
  ...news.map(([zh, text]) => [`news "${zh.slice(0, 24)}"`, zh, text]),
  ...Object.entries(ru).map(([key, text]) => [key, null, text])
];
const shown = (problems) => assert.deepEqual(problems.slice(0, 20), [], `${problems.length} problems`);

test('every Chinese text of the built data has its Russian', () => {
  const missing = new Set();
  const seen = new Set();
  const visit = (value, file) => {
    if (!value || typeof value !== 'object' || seen.has(value)) return;
    seen.add(value);
    if (needsTranslation(value.zh) && ('vi' in value || 'en' in value) && !value.ru) missing.add(`${file}: ${value.zh.slice(0, 40)}`);
    for (const child of Object.values(value)) visit(child, file);
  };
  for (const file of fs.readdirSync('data/normalized').filter((name) => name.endsWith('.json'))) {
    visit(JSON.parse(fs.readFileSync(path.join('data/normalized', file), 'utf8')), file);
  }
  shown([...missing]);
});

test('Russian texts are Russian: letters, placeholders, quotation marks', () => {
  const marks = (text) => [...text.matchAll(/\{[^}]*\}|<[^>]+>/g)].map((match) => match[0]);
  const problems = [];
  for (const [where, zh, text] of all) {
    if (!text.trim()) problems.push(`${where}: empty`);
    if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\u3000-\u303f\uff00-\uffef]/u.test(text)) problems.push(`${where}: characters of Chinese or Japanese`);
    // A Latin "c" or "o" inside a Russian word looks right, and no search finds the word.
    const mixed = text.match(/\p{L}*(?:\p{Script=Cyrillic}\p{Script=Latin}|\p{Script=Latin}\p{Script=Cyrillic})\p{L}*/u);
    if (mixed) problems.push(`${where}: "${mixed[0]}" mixes Cyrillic and Latin letters`);
    if (text.split(/<[^>]+>/).some((part) => /["”]/.test(part))) problems.push(`${where}: quotation marks other than «» and „“`);
    if ((text.match(/«/g)?.length ?? 0) !== (text.match(/»/g)?.length ?? 0)) problems.push(`${where}: « without »`);
    if (/\.\.\./.test(text)) problems.push(`${where}: three dots instead of an ellipsis`);
    if (/ [-–] /.test(text)) problems.push(`${where}: a dash is " — "`);
    if (/\d %/.test(text)) problems.push(`${where}: "%" stands without a space`);
    // Two diaries of the game set their columns with spaces.
    if (/ [,.!?;:](?!\d)|[^\S\n] | \n(?! \n)/.test(text) && !/ \n| {8}/.test(zh ?? '')) problems.push(`${where}: a space too many`);
    if (zh === null) continue;
    const extra = marks(text).filter((mark) => !marks(zh).includes(mark));
    // Narration speaks to the reader, so it may leave the player's name out.
    const missing = marks(zh).filter((mark) => !/player/i.test(mark) && !marks(text).includes(mark));
    if (extra.length || missing.length) problems.push(`${where}: placeholders differ (missing ${missing}, extra ${extra})`);
  }
  shown(problems);
});

test('nothing tells whether the player is a man or a woman', () => {
  // The past tense and short adjectives show the gender, so what the player does is in the present tense.
  const between = '(?:(?:и|не|уже|так|сам|нам|мне|вам|его|её|их|всё|это|тоже|ещё|вдруг|опять|снова|наконец|чуть) )*';
  const after = new RegExp(`^ ${between}(?:\\p{L}{2,}(?:л|лся|ла|лась)|рад|рада|готов|готова|занят|занята|уверен|прав|права|один|одна)(?!\\p{L})`, 'u');
  const before = /(?:^|\P{L})\p{L}{2,}(?:л|лся|ла|лась) $/u;
  const problems = [];
  for (const [where, , text] of all) {
    for (const { index, match, office } of playerMentions(text, 'ru')) {
      const said = after.exec(text.slice(index + match.length))?.[0] ?? before.exec(text.slice(0, index))?.[0];
      if (said && !office) problems.push(`${where}: "${said.trim()}" with the player as its subject`);
    }
  }
  shown(problems);
});

// docs/RUSSIAN.md, "Combat texts": the wording on the right is the one to use.
const COMBAT_WORDING = [
  [/\d сек(?!\.)|\d секунд|\d с(?!\p{L})/u, 'N сек.'],
  [/\d\.\d/, 'a decimal comma'],
  [/(?<!\p{L})(?:АТК|ЗАЩ|ХП|здоровья)(?!\p{L})/iu, 'сила атаки, защита, HP'],
  [/критическ\p{L}+ (?:урон|шанс)/iu, 'крит. урон, крит. шанс'],
  [/ульт|суперспособност/iu, 'сверхспособность'],
  [/урон в размере|урона? равен/iu, 'урон, равный N% силы атаки'],
  [/(?<!\p{L})(?:стак|сло[йяёе]|складыва|суммиру)/iu, 'заряды: до N зарядов'],
  [/баф|положительн\p{L}+ эффект|отрицательн\p{L}+ эффект/iu, 'усиление, ослабление'],
  [/откат|кулдаун/iu, 'перезарядка'],
  [/метр/iu, 'в радиусе N м']
];

test('skills, talents, Tidemarks, enemies and buffs say the same thing in the same words', () => {
  const built = (name) => JSON.parse(fs.readFileSync(path.join('data/normalized', name), 'utf8'));
  const combat = [
    ...built('skills.json').map((skill) => skill.description),
    ...built('characters.json').flatMap((character) => (character.talents ?? []).map((talent) => talent.description)),
    ...built('tidemarks.json').flatMap((card) => [...(card.equipDesc ?? []).map((row) => row.value), ...(card.talents ?? []).map((talent) => talent.description)]),
    ...built('enemies.json').flatMap((enemy) => (enemy.skills ?? []).map((skill) => skill.description)),
    ...built('buffs.json').map((buff) => buff.description)
  ].filter((text) => text?.ru);
  assert.ok(combat.length > 500, `${combat.length} combat texts`);
  const problems = new Set();
  for (const { zh, ru: text } of combat) {
    for (const [wrong, right] of COMBAT_WORDING) if (wrong.test(text)) problems.add(`"${text.match(wrong)[0]}" instead of ${right}: ${text.slice(0, 60)}`);
    if (!text.includes('{0}') && !/[.!?]$/.test(text)) problems.add(`no full stop: ${text.slice(-30)}`);
    // Every percentage of the original is in the translation.
    const percentages = (value) => [...value.replaceAll(',', '.').matchAll(/\d+(?:\.\d+)?%/g)].map((match) => match[0]);
    const lost = percentages(zh).filter((value) => !percentages(text).includes(value));
    if (lost.length) problems.add(`${lost} is missing: ${text.slice(0, 60)}`);
  }
  shown([...problems]);
});

test('a word after a number has the form Russian needs', () => {
  registerMessages('ru', { ...ru, 'test.days': '{n} {n|день|дня|дней}' });
  const days = (n) => tf('ru', 'test.days', { n });
  assert.deepEqual([1, 2, 5, 11, 12, 14, 21, 22, 25, 100, 101, 111, 112].map(days), [
    '1 день', '2 дня', '5 дней', '11 дней', '12 дней', '14 дней', '21 день', '22 дня', '25 дней', '100 дней', '101 день', '111 дней', '112 дней'
  ]);
  assert.equal(days('1,5'), '1,5 дня');
  assert.equal(days('1\u00a0002'), '1\u00a0002 дня');
  const broken = Object.entries(ru).filter(([, text]) => [...text.matchAll(/\{(\w+)\|([^{}]*)\}/g)].some(([, , forms]) => forms.split('|').length !== 3));
  assert.deepEqual(broken, []);
});
