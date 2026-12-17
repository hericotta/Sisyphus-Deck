import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// LQA technical layer for the in-repo story translations
// (data/localization/story-literal-translations.json):
// TECH-001 placeholders, TECH-002 numbers, TECH-003 no Han in vi/en targets,
// TECH-004 no source echo, TECH-005 not empty.
const entries = JSON.parse(fs.readFileSync('data/localization/story-literal-translations.json', 'utf8')).entries;

const HAN = /\p{Script=Han}/u;
const placeholders = (text) => [...text.matchAll(/\{[^}]*\}|%[sd@]|<[^>]+>/g)].map((match) => match[0]).sort();
// The game's proper noun "0能量" is officially translated as "Zero Energy"
// (VI "Năng Lượng Zero"): its numeral is spelled out, so normalize it before
// comparing numeric literals. Nothing else is exempt.
const spellOut = (text) => text.replace(/\bZero Energy\b/gi, '0').replace(/\bNăng Lượng Zero\b/gi, '0');
const numbers = (text) => [...spellOut(text).matchAll(/\d+(?:\.\d+)?/g)].map((match) => match[0]).sort();

test('every story literal translation keeps placeholders, numbers and script', () => {
  const problems = [];
  for (const [zh, translation] of Object.entries(entries)) {
    for (const lang of ['vi', 'en']) {
      const target = translation[lang];
      if (!target) continue;
      const where = `${lang} "${zh.slice(0, 40)}"`;
      if (!target.trim()) problems.push(`${where}: empty target`);
      if (HAN.test(target)) problems.push(`${where}: Han characters in a ${lang} target`);
      if (target === zh && HAN.test(zh)) problems.push(`${where}: target equals the Chinese source`);
      const missing = placeholders(zh).filter((token) => !placeholders(target).includes(token));
      const extra = placeholders(target).filter((token) => !placeholders(zh).includes(token));
      if (missing.length || extra.length) problems.push(`${where}: placeholders differ (missing ${missing}, extra ${extra})`);
      const sourceNumbers = numbers(zh);
      const targetNumbers = numbers(target);
      if (sourceNumbers.join(',') !== targetNumbers.join(',')) {
        problems.push(`${where}: numbers differ (${sourceNumbers} vs ${targetNumbers})`);
      }
    }
  }
  assert.deepEqual(problems, []);
});
