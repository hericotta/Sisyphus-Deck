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

function problemsFor(zh, target, where) {
  const problems = [];
  if (!target.trim()) problems.push(`${where}: empty target`);
  if (HAN.test(target)) problems.push(`${where}: Han characters in the target`);
  if (target === zh && HAN.test(zh)) problems.push(`${where}: target equals the Chinese source`);
  const missing = placeholders(zh).filter((token) => !placeholders(target).includes(token));
  const extra = placeholders(target).filter((token) => !placeholders(zh).includes(token));
  if (missing.length || extra.length) problems.push(`${where}: placeholders differ (missing ${missing}, extra ${extra})`);
  const sourceNumbers = numbers(zh);
  const targetNumbers = numbers(target);
  if (sourceNumbers.join(',') !== targetNumbers.join(',')) problems.push(`${where}: numbers differ (${sourceNumbers} vs ${targetNumbers})`);
  return problems;
}

const entries = JSON.parse(fs.readFileSync('data/localization/story-literal-translations.json', 'utf8')).entries;

test('every story literal translation keeps placeholders, numbers and script', () => {
  const problems = [];
  for (const [zh, translation] of Object.entries(entries)) {
    for (const lang of ['vi', 'en']) {
      const target = translation[lang];
      if (target) problems.push(...problemsFor(zh, target, `${lang} "${zh.slice(0, 40)}"`));
    }
  }
  assert.deepEqual(problems, []);
});

// The archive character chapters follow the same rules; the Chinese source
// lives in data/archive-overlay/character-story.json keyed heroId:level.
const characterChapters = JSON.parse(fs.readFileSync('data/archive-overlay/character-story.json', 'utf8')).chapters;
const characterTranslations = JSON.parse(fs.readFileSync('data/archive-overlay/character-story-translations.json', 'utf8')).chapters;
const chapterSource = new Map();
for (const [heroId, chapters] of Object.entries(characterChapters)) {
  for (const chapter of chapters) chapterSource.set(`${heroId}:${chapter.level}`, chapter.text);
}

test('every archive character chapter translation keeps placeholders, numbers and script', () => {
  const problems = [];
  for (const [key, translation] of Object.entries(characterTranslations)) {
    const zh = chapterSource.get(key);
    if (!zh) {
      problems.push(`${key}: no source chapter`);
      continue;
    }
    for (const lang of ['vi', 'en']) {
      const target = translation[lang];
      if (target) problems.push(...problemsFor(zh, target, `${key} ${lang}`));
    }
  }
  assert.deepEqual(problems, []);
});

test('no archive chapter of a hero repeats another one', () => {
  const repeated = [];
  for (const [heroId, chapters] of Object.entries(characterChapters)) {
    for (const chapter of chapters) {
      const other = chapters.find((candidate) => candidate !== chapter && candidate.text.includes(chapter.text));
      if (other) repeated.push(`${heroId}: chapter ${other.level} contains chapter ${chapter.level}`);
    }
  }
  assert.deepEqual(repeated, []);
  assert.deepEqual([...chapterSource.keys()].sort(), Object.keys(characterTranslations).sort(), 'every chapter has its translation');
});

test('archive chapters keep the paragraphs of the Chinese source', () => {
  const problems = [];
  // An empty line in the source stays an empty line in the translation.
  const shape = (text) => text.split('\n').map((line) => (line.trim() ? 'x' : '-')).join('');
  for (const [key, translation] of Object.entries(characterTranslations)) {
    for (const lang of ['vi', 'en']) {
      if (shape(translation[lang]) !== shape(chapterSource.get(key))) problems.push(`${lang} ${key}`);
    }
  }
  assert.deepEqual(problems, []);
});
