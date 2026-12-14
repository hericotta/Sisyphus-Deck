#!/usr/bin/env node
/**
 * Applies reviewed narrative fix candidates to the committed Crowdin exports.
 *
 * Default is a dry run: it reads the candidates and the exports, reports what
 * would change, and writes nothing.
 *
 * Safety rules:
 *   - a candidate is applied only when the export still contains exactly the
 *     reviewed `before` text; if the current text differs, it is reported as a
 *     conflict and skipped (never overwrite newer work);
 *   - a candidate whose export already equals `after` is reported as done;
 *   - the source TextMap is never touched;
 *   - `--write` patches key-level entries in place (never replaces a whole
 *     export from another branch) and copies each file to a timestamped backup
 *     under data/localization/backups/ before writing;
 *   - writes are atomic (temporary file + rename).
 *
 * Usage:
 *   node scripts/localization/apply-narrative-fixes.mjs            # dry run
 *   node scripts/localization/apply-narrative-fixes.mjs --write    # apply
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const WRITE = process.argv.includes('--write');
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

// Crowdin locale id -> committed export directory. `vi` maps to `vi-VN` and
// `en` to `en` (en-US is byte-identical), matching build-coverage-matrix.mjs.
const EXPORTS = {
  en: 'data/crowdin/en/data/source/StringCn_zh-Hans.textmap.json',
  vi: 'data/crowdin/vi-VN/data/source/StringCn_zh-Hans.textmap.json'
};

const candidatesFile = path.join(ROOT, 'data/localization/narrative-fix-candidates.json');
const { candidates } = readJson(candidatesFile);
const backupDir = path.join(
  ROOT,
  'data/localization/backups',
  `narrative-fix-${new Date().toISOString().replace(/[:.]/g, '-')}`
);

const summary = {};
for (const locale of Object.keys(EXPORTS)) {
  const exportPath = path.join(ROOT, EXPORTS[locale]);
  if (!fs.existsSync(exportPath)) {
    summary[locale] = { status: 'export-missing', path: EXPORTS[locale] };
    continue;
  }
  const data = readJson(exportPath);
  const stats = { candidates: 0, applicable: 0, alreadyApplied: 0, conflict: 0, missingKey: 0 };
  const conflicts = [];
  const applicable = [];
  for (const candidate of candidates.filter((entry) => entry.locale === locale)) {
    stats.candidates += 1;
    if (!(candidate.key in data)) { stats.missingKey += 1; continue; }
    const current = String(data[candidate.key]);
    if (current === candidate.before) {
      stats.applicable += 1;
      applicable.push(candidate);
    } else if (current === candidate.after) {
      stats.alreadyApplied += 1;
    } else {
      stats.conflict += 1;
      if (conflicts.length < 10) conflicts.push({ key: candidate.key, current: current.slice(0, 80) });
    }
  }
  if (WRITE && applicable.length) {
    fs.mkdirSync(path.join(backupDir, path.dirname(EXPORTS[locale])), { recursive: true });
    fs.copyFileSync(exportPath, path.join(backupDir, EXPORTS[locale]));
    for (const candidate of applicable) data[candidate.key] = candidate.after;
    const temp = `${exportPath}.tmp-${process.pid}`;
    fs.writeFileSync(temp, `${JSON.stringify(data, null, 2)}\n`);
    fs.renameSync(temp, exportPath);
  }
  summary[locale] = { ...stats, path: EXPORTS[locale], conflicts };
}

console.log(WRITE ? 'mode: write' : 'mode: dry run (pass --write to apply)');
for (const [locale, stats] of Object.entries(summary)) {
  if (stats.status) { console.log(`${locale}: ${stats.status} (${stats.path})`); continue; }
  console.log(
    `${locale}: ${stats.applicable} applicable, ${stats.alreadyApplied} already applied, ` +
    `${stats.conflict} conflict, ${stats.missingKey} missing key (of ${stats.candidates})`
  );
  for (const conflict of stats.conflicts) console.log(`  conflict ${conflict.key}: ${conflict.current}`);
}
if (WRITE) console.log(`\nBackups: ${path.relative(ROOT, backupDir)}`);
