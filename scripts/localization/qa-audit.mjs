#!/usr/bin/env node
/**
 * Offline localization QA over the committed Crowdin exports in data/crowdin.
 *
 * Checks every locale directory against the zh-CN source files listed in
 * data/crowdin/file-map.json:
 *   - empty / echo / leftover Chinese / replacement characters
 *   - placeholder, tag and number multiset mismatches
 *   - unbalanced brackets, glued words, repeated fragments
 *   - duplicate targets across different sources
 *
 * Writes data/localization/qa-audit-report.json and prints a summary table.
 * This is a mechanical audit: it does not claim semantic quality.
 *
 * Usage: node scripts/localization/qa-audit.mjs [--strict]
 *   --strict exits 1 when a locale has placeholder or encoding errors.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const STRICT = process.argv.includes('--strict');
const TRANSLATIONS = path.join(ROOT, 'data/crowdin');
const fileMap = JSON.parse(fs.readFileSync(path.join(TRANSLATIONS, 'file-map.json'), 'utf8'));
const sourceLanguage = fileMap.sourceLanguage ?? 'zh-CN';

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const locales = fs
  .readdirSync(TRANSLATIONS, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

function placeholders(text) {
  const found = [];
  for (const m of String(text).matchAll(/\{[^{}]*\}/g)) found.push(`curly:${m[0]}`);
  for (const m of String(text).matchAll(/<[^<>]+>/g)) found.push(`tag:${m[0]}`);
  for (const m of String(text).matchAll(/%(\d+\$)?[sdif@]/g)) found.push(`printf:${m[0]}`);
  return found;
}
const numbers = (text) => (String(text).match(/\d+(?:[.,]\d+)?/g) ?? []).sort();
const countMap = (list) => list.reduce((map, item) => ((map[item] = (map[item] ?? 0) + 1), map), {});
function multisetDiff(a, b) {
  const ma = countMap(a);
  const mb = countMap(b);
  const out = [];
  for (const key of new Set([...Object.keys(ma), ...Object.keys(mb)])) {
    if ((ma[key] ?? 0) !== (mb[key] ?? 0)) out.push(`${key} (src ${ma[key] ?? 0} / tgt ${mb[key] ?? 0})`);
  }
  return out;
}
function walkStrings(node, visit, trail = []) {
  if (typeof node === 'string') return visit(trail, node);
  if (Array.isArray(node)) return node.forEach((item, index) => walkStrings(item, visit, [...trail, index]));
  if (node && typeof node === 'object') {
    for (const [key, value] of Object.entries(node)) walkStrings(value, visit, [...trail, key]);
  }
}

const report = {
  generatedAt: new Date().toISOString(),
  sourceLanguage,
  method: 'mechanical checks over committed exports; no semantic verification',
  locales: {}
};

for (const locale of locales) {
  const stats = {
    filesExpected: 0, filesPresent: 0, entries: 0,
    empty: 0, echo: 0, han: 0, replacement: 0,
    placeholder: 0, numbers: 0, bracket: 0, glued: 0, repeated: 0, duplicateTargets: 0
  };
  const samples = { han: [], placeholder: [], replacement: [] };
  const targetIndex = new Map();
  for (const fileEntry of fileMap.files ?? []) {
    stats.filesExpected += 1;
    const relative = fileEntry.translationPath ?? fileEntry.source;
    const file = path.join(TRANSLATIONS, locale, relative);
    if (!fs.existsSync(file)) continue;
    stats.filesPresent += 1;
    let source;
    let target;
    try {
      source = readJson(path.join(ROOT, fileEntry.source));
      target = readJson(file);
    } catch {
      continue;
    }
    const pairs = [];
    if (Array.isArray(source) && Array.isArray(target)) {
      const length = Math.min(source.length, target.length);
      for (let i = 0; i < length; i += 1) {
        const sourceStrings = new Map();
        walkStrings(source[i], (trail, text) => sourceStrings.set(trail.join('.'), text));
        walkStrings(target[i], (trail, text) => {
          const key = trail.join('.');
          if (sourceStrings.has(key)) pairs.push([`${i}:${key}`, sourceStrings.get(key), text]);
        });
      }
    } else if (source && target && typeof source === 'object' && typeof target === 'object') {
      for (const [key, value] of Object.entries(target)) {
        if (typeof value === 'string' && typeof source[key] === 'string') pairs.push([key, source[key], value]);
      }
    }
    for (const [key, sourceText, targetText] of pairs) {
      {
        stats.entries += 1;
        if (!String(targetText).trim()) stats.empty += 1;
        if (String(targetText).trim() === String(sourceText).trim()) stats.echo += 1;
        if (/[\u4e00-\u9fff]/.test(targetText)) {
          stats.han += 1;
          if (samples.han.length < 5) samples.han.push({ key, target: String(targetText).slice(0, 60) });
        }
        if (String(targetText).includes('\uFFFD')) {
          stats.replacement += 1;
          if (samples.replacement.length < 5) samples.replacement.push({ key, target: String(targetText).slice(0, 60) });
        }
        const placeholderDiff = multisetDiff(placeholders(sourceText), placeholders(targetText));
        if (placeholderDiff.length) {
          stats.placeholder += 1;
          if (samples.placeholder.length < 5) samples.placeholder.push({ key, diff: placeholderDiff.join(', ') });
        }
        if (multisetDiff(numbers(sourceText), numbers(targetText)).length) stats.numbers += 1;
        for (const [open, close] of [['(', ')'], ['[', ']'], ['{', '}'], ['「', '」'], ['『', '』'], ['【', '】']]) {
          if ((String(targetText).split(open).length - 1) !== (String(targetText).split(close).length - 1)) { stats.bracket += 1; break; }
        }
        if (/[\p{Ll}][\p{Lu}]/u.test(targetText)) stats.glued += 1;
        if (/\b(\S{3,})\s+\1\b/iu.test(targetText)) stats.repeated += 1;
      }
      if (typeof targetText === 'string' && targetText.trim()) {
        const key = targetText.trim();
        if (!targetIndex.has(key)) targetIndex.set(key, new Set());
        targetIndex.get(key).add(String(sourceText).trim());
      }
    }
  }
  for (const sources of targetIndex.values()) if (sources.size > 1) stats.duplicateTargets += 1;
  report.locales[locale] = { ...stats, samples };
}

const outFile = path.join(ROOT, 'data/localization/qa-audit-report.json');
fs.writeFileSync(outFile, JSON.stringify(report, null, 2));
console.log(`locale   files  entries  han  placeholder  numbers  empty  echo  bracket  dupTargets`);
for (const [locale, s] of Object.entries(report.locales)) {
  console.log(
    `${locale.padEnd(8)} ${String(s.filesPresent + '/' + s.filesExpected).padEnd(6)} ${String(s.entries).padEnd(8)} ${String(s.han).padEnd(4)} ${String(s.placeholder).padEnd(12)} ${String(s.numbers).padEnd(8)} ${String(s.empty).padEnd(6)} ${String(s.echo).padEnd(5)} ${String(s.bracket).padEnd(8)} ${s.duplicateTargets}`
  );
}
console.log(`\nReport: ${path.relative(ROOT, outFile)}`);
if (STRICT) {
  const broken = Object.entries(report.locales).filter(([, s]) => s.placeholder > 0 || s.replacement > 0);
  if (broken.length) {
    console.error(`strict: locales with placeholder/encoding errors: ${broken.map(([l]) => l).join(', ')}`);
    process.exit(1);
  }
}
