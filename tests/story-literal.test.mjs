import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// LQA technical layer for in-repo translations:
// TECH-001 placeholders, TECH-002 numbers, TECH-003 no Han in vi/en targets,
// TECH-004 no source echo, TECH-005 not empty.
const HAN = /\p{Script=Han}/u;
const placeholders = (text) => [...text.matchAll(/\{[^}]*\}|%[sd@]|<[^>]+>/g)].map((match) => match[0]).sort();

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// Established proper-noun/number spellings:
// - "0能量" is officially "Zero Energy" (VI "Năng Lượng Zero") - the numeral is spelled out;
// - English dates spell the month ("September 12" = 9月12日).
const MONTH_DAY = /\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2})\b/g;
const canonicalNumbers = (text) => text
  .replace(MONTH_DAY, (_, month, day) => `${MONTHS.indexOf(month) + 1} ${day}`)
  .replace(/\bZero Energy\b/gi, '0')
  .replace(/\bNăng Lượng Zero\b/gi, '0');
const numbers = (text) => [...canonicalNumbers(text).matchAll(/\d+(?:\.\d+)?/g)].map((match) => match[0]).sort();

// The narration speaks to the reader: where the Chinese has {Player} it says "bạn" / "you"
// (owner, 2026-12-22). A line that somebody says keeps {Player}, and so does every other text.
const script = JSON.parse(fs.readFileSync('data/archive-overlay/story-lines.json', 'utf8'));
const lines = [...Object.values(script.chapters), ...Object.values(script.extraChapters)].flatMap((chapter) => chapter.lines);
const spoken = new Set(lines.filter((line) => line.label).map((line) => line.text));
const narrated = new Set(lines.filter((line) => !line.label && !spoken.has(line.text)).map((line) => line.text));
const READER = { vi: /(?<!\p{L})bạn(?!\p{L})/iu, en: /\byou(?:r|rs|rself)?\b/i };

function problemsFor(zh, target, where, lang) {
  const problems = [];
  if (!target.trim()) problems.push(`${where}: empty target`);
  if (HAN.test(target)) problems.push(`${where}: Han characters in the target`);
  if (target === zh && HAN.test(zh)) problems.push(`${where}: target equals the Chinese source`);
  const toReader = narrated.has(zh) && READER[lang].test(target);
  const missing = placeholders(zh).filter((token) => !placeholders(target).includes(token) && !(toReader && token === '{Player}'));
  const extra = placeholders(target).filter((token) => !placeholders(zh).includes(token));
  if (missing.length || extra.length) problems.push(`${where}: placeholders differ (missing ${missing}, extra ${extra})`);
  const sourceNumbers = numbers(zh);
  const targetNumbers = numbers(target);
  if (sourceNumbers.join(',') !== targetNumbers.join(',')) problems.push(`${where}: numbers differ (${sourceNumbers} vs ${targetNumbers})`);
  return problems;
}

const { entries, lines: ownLines } = JSON.parse(fs.readFileSync('data/localization/story-literal-translations.json', 'utf8'));

test('every story literal translation keeps placeholders, numbers and script', () => {
  const problems = [];
  for (const [zh, translation] of Object.entries(entries)) {
    for (const lang of ['vi', 'en']) {
      const target = translation[lang];
      if (target) problems.push(...problemsFor(zh, target, `${lang} "${zh.slice(0, 40)}"`, lang));
    }
  }
  assert.deepEqual(problems, []);
});

test('a line with its own wording is the line it was written for, and needs it', () => {
  const chapters = new Map([...script.chapters, ...script.extraChapters].map((chapter) => [chapter.fileName, chapter.lines]));
  const problems = [];
  for (const [at, { zh, ...own }] of Object.entries(ownLines)) {
    const [fileName, line] = at.split(':');
    assert.equal(chapters.get(fileName)?.[line]?.text, zh, `${at}: another line stands here now`);
    assert.ok(Object.keys(own).length > 0, `${at}: no translation`);
    for (const [lang, target] of Object.entries(own)) {
      assert.ok(['vi', 'en'].includes(lang), `${at}: ${lang}`);
      assert.notEqual(target, entries[zh][lang], `${at}: the same as the shared ${lang} text`);
      problems.push(...problemsFor(zh, target, `${lang} ${at}`, lang));
    }
  }
  assert.deepEqual(problems, []);
});

test('the narration speaks of the player as the reader, in both languages', () => {
  const narration = Object.entries(entries).filter(([zh]) => narrated.has(zh) && zh.includes('{Player}'));
  assert.ok(narration.length >= 10, `${narration.length} narrated lines with the player`);
  for (const [zh, translation] of narration) {
    for (const lang of ['vi', 'en']) {
      assert.doesNotMatch(translation[lang], /\{Player\}/i, `${lang}: ${zh.slice(0, 40)}`);
      assert.match(translation[lang], READER[lang], `${lang}: ${zh.slice(0, 40)}`);
    }
  }
});
