#!/usr/bin/env node
/**
 * Narrative localization audit over the committed source TextMap and the
 * normalized localization layer.
 *
 * Scope: narrative surfaces only (story summaries and titles, cabin and event
 * dialogue, crew lines, hero stories, touch lines, voice labels and
 * descriptions, hobby story titles, stage titles and descriptions, item/skin/
 * blueprint lore, monster lore, letters).
 *
 * Checks:
 *   - coverage of EN and VI per narrative family
 *   - empty / echo / leftover Han / fullwidth punctuation / U+FFFD
 *   - placeholder and number multiset mismatches
 *   - canonical name usage against docs/localization/narrative/NAMING_CONVENTIONS.md
 *   - forbidden name variants listed below (mirrors NAMING_CONVENTIONS §6)
 *   - observed proper-noun tokens that are not in the registry (review list)
 *
 * Writes data/localization/narrative-audit-report.json and prints a summary.
 * This is a mechanical audit: it does not claim semantic quality.
 *
 * Usage: node scripts/localization/narrative-audit.mjs [--strict]
 *   --strict exits 1 when a locale has placeholder, encoding or Han errors.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const STRICT = process.argv.includes('--strict');
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

const NARRATIVE_FAMILIES = [
  'AvgSummary', 'AvgTitle', 'CabinLine', 'PlayEventLine', 'CrewReply', 'CrewLine',
  'HeroStory', 'TouchLine', 'VoiceDes', 'VoiceName', 'HobbyStoryTitle',
  'StageName', 'StageDes', 'Material', 'MaterialDes', 'SubCardinfo', 'SubCardDes',
  'EquipName', 'EquipDes', 'SkinName', 'SkinDes', 'HeadDes', 'Buildings',
  'Blueprintname', 'BlueprintDes', 'BreakSting', 'Resource', 'ResourceDes',
  'Expitem', 'ExpitemDes', 'Gacha', 'Guide', 'HeroDes', 'HeroWarehouse',
  'MonsterCription', 'Monstername'
];

// Locale scope of the forbidden variants in NAMING_CONVENTIONS §6.
const FORBIDDEN = [
  { variant: 'Tịch Ngân', locales: ['vi'] },
  { variant: 'Yongzhou', locales: ['vi'] },
  { variant: 'Lưu Phong', locales: ['vi'] },
  { variant: 'Pilot', locales: ['en', 'vi'] },
  { variant: 'pilot', locales: ['en'] },
  { variant: 'Momo', locales: ['en', 'vi'] },
  { variant: 'G rugged Mod', locales: ['en', 'vi'] },
  { variant: 'Grugged Mod', locales: ['en', 'vi'] },
  { variant: 'Haiming', locales: ['en', 'vi'] },
  { variant: 'Miniter', locales: ['en'] },
  { variant: 'Viren', locales: ['vi'] },
  { variant: 'Velin', locales: ['en'] },
  { variant: 'Sevilin', locales: ['en'] },
  { variant: 'Sicvelin', locales: ['en'] },
  { variant: 'Siverin', locales: ['en'] },
  { variant: 'Opule', locales: ['en'] },
  { variant: 'Andoni', locales: ['en'] },
  { variant: 'Qiling', locales: ['en', 'vi'] },
  { variant: 'Sisyphos', locales: ['vi'] },
  { variant: 'Mikolo', locales: ['vi'] },
  { variant: 'Esailun', locales: ['en', 'vi'] },
  { variant: 'Hài Ảnh Miêu', locales: ['vi'] },
  { variant: 'Miêu Cua', locales: ['vi'] },
  { variant: 'triều đỏ', locales: ['vi'] }
];

const source = readJson(path.join(ROOT, 'data/source/StringCn_zh-Hans.textmap.json'));
const localization = readJson(path.join(ROOT, 'data/normalized/localization.json'));
const keys = Object.keys(source).filter((key) =>
  NARRATIVE_FAMILIES.some((family) => key.startsWith(`${family}.`))
);

const REGISTRY_FILE = path.join(ROOT, 'docs/localization/narrative/NAMING_CONVENTIONS.md');
const registry = [];
if (fs.existsSync(REGISTRY_FILE)) {
  const lines = fs.readFileSync(REGISTRY_FILE, 'utf8').split('\n');
  for (const line of lines) {
    const cells = line.split('|').map((cell) => cell.trim());
    // | zh-CN | en-US | vi-VN | Notes |  -> ['', zh, en, vi, notes, '']
    if (cells.length < 5) continue;
    const [zh, en, vi] = [cells[1], cells[2], cells[3]];
    if (!zh || zh === 'zh-CN' || /^-+$/.test(zh)) continue;
    registry.push({ zh, en, vi });
  }
}

function placeholders(text) {
  const found = [];
  for (const match of String(text).matchAll(/\{[^{}]*\}/g)) found.push(`curly:${match[0]}`);
  for (const match of String(text).matchAll(/<[^<>]+>/g)) found.push(`tag:${match[0]}`);
  for (const match of String(text).matchAll(/%(\d+\$)?[sdif@]/g)) found.push(`printf:${match[0]}`);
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

const report = {
  generatedAt: new Date().toISOString(),
  method: 'mechanical narrative checks over the source TextMap and normalized localization; no semantic verification',
  corpus: { families: NARRATIVE_FAMILIES, keys: keys.length },
  locales: {},
  letters: {},
  names: {}
};

// Letters are a game-table surface: source LetterTemplate.json, targets from the
// downloaded Crowdin exports.
try {
  const letterSource = readJson(path.join(
    ROOT, 'data/source/game-tables/ScarletTide-ZeroEra-GameTables/LetterTemplate.json'
  ));
  const rows = Array.isArray(letterSource) ? letterSource : Object.values(letterSource);
  report.letters = { source: rows.length, en: { filled: 0 }, vi: { filled: 0 } };
  for (const locale of ['en', 'vi']) {
    const file = path.join(
      ROOT, `data/crowdin/${locale}/data/source/game-tables/ScarletTide-ZeroEra-GameTables/LetterTemplate.json`
    );
    if (!fs.existsSync(file)) continue;
    const target = readJson(file);
    const targetRows = Array.isArray(target) ? target : Object.values(target);
    const stats = { filled: 0, empty: 0, han: 0, fullwidth: 0, placeholder: 0, numbers: 0 };
    const samples = { han: [], placeholder: [], fullwidth: [] };
    rows.forEach((sourceRow, index) => {
      const sourceText = String(sourceRow.Text ?? '');
      const targetText = String(targetRows[index]?.Text ?? '');
      if (!targetText.trim()) { stats.empty += 1; return; }
      stats.filled += 1;
      if (/[\u4e00-\u9fff]/.test(targetText)) {
        stats.han += 1;
        if (samples.han.length < 5) samples.han.push({ key: sourceRow.TextKey, target: targetText.slice(0, 80) });
      }
      if (/[，。：；！？「」『』【】]/.test(targetText)) {
        stats.fullwidth += 1;
        if (samples.fullwidth.length < 5) samples.fullwidth.push({ key: sourceRow.TextKey, target: targetText.slice(0, 80) });
      }
      const placeholderDiff = multisetDiff(placeholders(sourceText), placeholders(targetText));
      if (placeholderDiff.length) {
        stats.placeholder += 1;
        if (samples.placeholder.length < 5) samples.placeholder.push({ key: sourceRow.TextKey, diff: placeholderDiff.join(', ') });
      }
      if (multisetDiff(numbers(sourceText), numbers(targetText)).length) stats.numbers += 1;
    });
    report.letters[locale] = { ...stats, samples };
  }
} catch {
  report.letters = { status: 'unavailable' };
}

for (const locale of ['en', 'vi']) {
  const stats = {
    keys: keys.length, present: 0, empty: 0, echo: 0, han: 0, fullwidth: 0,
    replacement: 0, placeholder: 0, numbers: 0
  };
  const samples = { han: [], placeholder: [], fullwidth: [] };
  const texts = [];
  for (const key of keys) {
    const target = localization[locale]?.[key];
    const sourceText = source[key];
    if (!target || !String(target).trim()) { stats.empty += 1; continue; }
    stats.present += 1;
    texts.push(String(target));
    if (String(target).trim() === String(sourceText).trim()) stats.echo += 1;
    if (/[\u4e00-\u9fff]/.test(target)) {
      stats.han += 1;
      if (samples.han.length < 8) samples.han.push({ key, target: String(target).slice(0, 80) });
    }
    if (/[，。：；！？「」『』【】]/.test(target)) {
      stats.fullwidth += 1;
      if (samples.fullwidth.length < 8) samples.fullwidth.push({ key, target: String(target).slice(0, 80) });
    }
    if (String(target).includes('\uFFFD')) stats.replacement += 1;
    const placeholderDiff = multisetDiff(placeholders(sourceText), placeholders(target));
    if (placeholderDiff.length) {
      stats.placeholder += 1;
      if (samples.placeholder.length < 8) samples.placeholder.push({ key, diff: placeholderDiff.join(', ') });
    }
    if (multisetDiff(numbers(sourceText), numbers(target)).length) stats.numbers += 1;
  }
  report.locales[locale] = { ...stats, samples };

  // Proper-noun observations: capitalized tokens whose lowercase form never
  // appears, i.e. tokens that behave like names rather than sentence starts.
  const tokens = new Map();
  for (const text of texts) {
    for (const match of text.matchAll(/[\p{L}][\p{L}'’.-]{2,}/gu)) {
      const token = match[0].replace(/[.'’\-]+$/u, '');
      if (!token || token[0] !== token[0].toUpperCase() || token[0] === token[0].toLowerCase()) continue;
      tokens.set(token, (tokens.get(token) ?? 0) + 1);
    }
  }
  const lower = new Set();
  for (const text of texts) {
    for (const match of text.matchAll(/[\p{L}][\p{L}'’.-]{2,}/gu)) {
      const token = match[0].replace(/[.'’\-]+$/u, '');
      if (token && token === token.toLowerCase()) lower.add(token);
    }
  }
  const canonical = new Set(registry.map((row) => (locale === 'en' ? row.en : row.vi)).filter(Boolean));
  const observed = [...tokens.entries()]
    .filter(([token, count]) => count >= 2 && !lower.has(token.toLowerCase()) && !canonical.has(token))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 60)
    .map(([token, count]) => ({ token, count }));
  report.names[locale] = {
    canonicalCounts: [...canonical].map((name) => ({
      name,
      count: texts.reduce((sum, text) => sum + (text.includes(name) ? 1 : 0), 0)
    })).filter((entry) => entry.count > 0).sort((a, b) => b.count - a.count),
    forbidden: FORBIDDEN.filter((entry) => entry.locales.includes(locale)).map((entry) => ({
      variant: entry.variant,
      count: texts.reduce((sum, text) => {
        const escaped = entry.variant.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const plural = /[\p{L}]$/u.test(entry.variant) ? 's?' : '';
        const pattern = new RegExp(`(?<![\\p{L}\\p{N}])${escaped}${plural}(?![\\p{L}\\p{N}])`, 'u');
        return sum + (pattern.test(text) ? 1 : 0);
      }, 0)
    })).filter((entry) => entry.count > 0),
    observedButNotCanonical: observed
  };
}

const outFile = path.join(ROOT, 'data/localization/narrative-audit-report.json');
fs.writeFileSync(outFile, `${JSON.stringify(report, null, 2)}\n`);
console.log(`narrative keys: ${report.corpus.keys}`);
console.log('locale  present  empty  echo  han  fullwidth  placeholder  numbers');
for (const [locale, stats] of Object.entries(report.locales)) {
  console.log(
    `${locale.padEnd(6)} ${String(stats.present).padEnd(7)} ${String(stats.empty).padEnd(6)} ${String(stats.echo).padEnd(5)} ${String(stats.han).padEnd(4)} ${String(stats.fullwidth).padEnd(10)} ${String(stats.placeholder).padEnd(12)} ${stats.numbers}`
  );
}
console.log(`letters: ${report.letters.source ?? '?'} source, ${report.letters.en?.filled ?? '?'} EN, ${report.letters.vi?.filled ?? '?'} VI`);
for (const [locale, names] of Object.entries(report.names)) {
  const forbidden = names.forbidden.map((entry) => `${entry.variant} x${entry.count}`).join(', ') || 'none';
  console.log(`${locale} forbidden variants: ${forbidden}`);
}
console.log(`\nReport: ${path.relative(ROOT, outFile)}`);
if (STRICT) {
  const broken = Object.entries(report.locales).filter(([, stats]) =>
    stats.placeholder > 0 || stats.replacement > 0 || stats.han > 0
  );
  const lettersBroken = ['en', 'vi'].filter((locale) => {
    const stats = report.letters[locale];
    return stats && (stats.han > 0 || stats.placeholder > 0);
  });
  if (broken.length || lettersBroken.length) {
    console.error(`strict: narrative errors in: ${[...broken.map(([locale]) => locale), ...lettersBroken.map((locale) => `letters.${locale}`)].join(', ')}`);
    process.exit(1);
  }
}
