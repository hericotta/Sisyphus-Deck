#!/usr/bin/env node
/**
 * ZeroERA Batch Preparation for Translation Work
 *
 * Reads the coverage matrix and organizes all missing/insufficient phrase ×
 * locale pairs into deterministic translation batches per locale.
 *
 * Batch boundaries follow the methodology (content category + stable key order):
 *   character/profile, skills, equipment, items, buffs, enemies, drops, recipes,
 *   story, UI, system, tutorials, events, achievements, other.
 *
 * Output:
 *   data/localization/batches/<locale>/manifest.json   - batch index per locale
 *   data/localization/batches/<locale>/batch-*.json    - individual batch files
 *
 * No Crowdin API calls are made. This is purely local preparation.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();
const MATRIX_PATH = path.join(ROOT, 'data', 'localization', 'coverage-matrix.json');
const BATCHES_ROOT = path.join(ROOT, 'data', 'localization', 'batches');

const LOCALES = [
  'de', 'en', 'fr', 'id', 'it', 'ja', 'ko', 'pt-PT', 'ru', 'th', 'vi'
];

const BATCH_SIZE = 50; // phrases per batch

function fail(message) {
  console.error(`prepare-batches: ${message}`);
  process.exitCode = 1;
  throw new Error(message);
}

function readJson(file) {
  const buffer = fs.readFileSync(file);
  const text = buffer.toString('utf8').replace(/^\uFEFF/, '');
  return JSON.parse(text);
}

/**
 * Categorize a phrase by its source key prefix / content type.
 */
function categorize(phrase) {
  const key = (phrase.sourceKey || '').toUpperCase();
  const file = (phrase.sourceFile || '').toUpperCase();
  const source = phrase.sourceText || '';

  // UI strings
  if (key.startsWith('UI.')) return 'UI';
  // Skills / combat
  if (key.includes('SKILL') || key.includes('ATTACK') || key.includes('ULTIMATE') ||
      key.includes('DESRTW') || key.includes('DESC') || key.includes('BUFF')) {
    if (key.includes('HERO') || key.includes('RYDON') || key.includes('IGNA') ||
        key.includes('SERVAL') || key.includes('SEVERIN')) return 'skills';
    return 'skills';
  }
  // Equipment / items
  if (key.includes('EQUIP') || key.includes('ITEM') || key.includes('BLUEPRINT') ||
      key.includes('BUILDING') || key.includes('MATERIAL')) return 'equipment';
  // Story / narrative
  if (key.includes('STORY') || key.includes('CABINLINE') || key.includes('MAIL') ||
      key.includes('AVG') || key.includes('DIARY') || key.includes('LETTER')) return 'story';
  // Characters / heroes
  if (key.includes('HERO') || key.includes('HERONAME') || key.includes('MONSTER')) {
    return 'characters';
  }
  // System / tutorial / events
  if (key.includes('TUTORIAL') || key.includes('SYSTEM') || key.includes('EVENT') ||
      key.includes('ACHIEV') || key.includes('ABYSS') || key.includes('STAGE')) return 'system';
  // Buffs / effects
  if (key.includes('BUFF') || key.includes('EFFECT') || key.includes('COND')) return 'buffs';
  // Drops / recipes
  if (key.includes('DROP') || key.includes('RECIPE') || key.includes('COMPOSE')) return 'drops';
  // Game table internal fields
  if (file.includes('GAMETABLES')) return 'game-tables';

  return 'other';
}

/**
 * Determine category order for deterministic batching.
 */
const CATEGORY_ORDER = [
  'UI', 'skills', 'characters', 'equipment', 'items', 'buffs', 'enemies',
  'drops', 'recipes', 'story', 'system', 'tutorials', 'events', 'achievements',
  'game-tables', 'other'
];

function categoryRank(cat) {
  const i = CATEGORY_ORDER.indexOf(cat);
  return i >= 0 ? i : CATEGORY_ORDER.length;
}

const matrix = readJson(MATRIX_PATH);
const phrasesByLocale = new Map();

for (const row of matrix.matrix) {
  const locale = row.targetLocale;
  // Include phrases that need translation work:
  // - untranslated (no existing translation)
  // - seed-candidate (seed exists but not final translation)
  // - correction-pending (vi confirmed defects)
  if (row.seedTranslationStatus === 'untranslated' ||
      row.seedTranslationStatus === 'seed-candidate' ||
      row.correctionStatus === 'correction-pending') {
    if (!phrasesByLocale.has(locale)) phrasesByLocale.set(locale, []);
    phrasesByLocale.get(locale).push(row);
  }
}

fs.mkdirSync(BATCHES_ROOT, { recursive: true });

const batchIndex = {
  schemaVersion: 1,
  generatedAt: new Date().toISOString(),
  source: 'data/localization/coverage-matrix.json',
  locales: {},
  totalBatches: 0,
  totalPhrases: 0,
  notes: 'Deterministic batches by content category and stable key order. '
    + 'Seed candidates are NOT counted as final translation. '
    + 'No Crowdin API calls made in this step.'
};

let grandTotalBatches = 0;
let grandTotalPhrases = 0;

for (const locale of LOCALES) {
  const rows = phrasesByLocale.get(locale) || [];
  // Sort by category, then by phraseId for deterministic order
  rows.sort((a, b) => {
    const ra = categoryRank(categorize(a));
    const rb = categoryRank(categorize(b));
    if (ra !== rb) return ra - rb;
    return Number(a.phraseId) - Number(b.phraseId);
  });

  const localeDir = path.join(BATCHES_ROOT, locale);
  fs.mkdirSync(localeDir, { recursive: true });

  const batches = [];
  let batchNum = 0;

  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    batchNum += 1;
    const batchRows = rows.slice(i, i + BATCH_SIZE);
    const batchId = `${locale}-batch-${String(batchNum).padStart(4, '0')}`;
    const checksum = crypto.createHash('sha256')
      .update(batchRows.map(r => `${r.phraseId}:${r.sourceKey}`).join('|'))
      .digest('hex');

    const batch = {
      schemaVersion: 1,
      batchId,
      locale,
      category: categorize(batchRows[0]),
      phraseCount: batchRows.length,
      sourceKeysChecksum: checksum,
      status: 'pending-translation',
      createdAt: new Date().toISOString(),
      phrases: batchRows.map(r => ({
        phraseId: r.phraseId,
        sourceKey: r.sourceKey,
        sourceText: r.sourceText,
        sourceFile: r.sourceFile,
        sourceTable: r.sourceTable,
        crowdinStringId: r.phraseId,
        existingTranslation: r.existingTranslation ?? null,
        xliffTargetState: r.xliffTargetState,
        xliffTargetText: r.xliffTargetText,
        xliffApprovedAttr: r.xliffApprovedAttr,
        seedTranslationStatus: r.seedTranslationStatus,
        correctionStatus: r.correctionStatus,
        validationStatus: r.validationStatus,
        reviewStatus: r.reviewStatus,
        crowdinUploadStatus: r.crowdinUploadStatus,
        crowdinReadbackStatus: r.crowdinReadbackStatus,
        approvalStatus: r.approvalStatus,
        needsTranslation: r.seedTranslationStatus === 'untranslated',
        isSeedCandidate: r.seedTranslationStatus === 'seed-candidate',
        isCorrection: r.correctionStatus === 'correction-pending'
      }))
    };

    const batchFile = path.join(localeDir, `batch-${String(batchNum).padStart(4, '0')}.json`);
    fs.writeFileSync(batchFile, JSON.stringify(batch, null, 2));
    batches.push(batchFile);
    grandTotalPhrases += batchRows.length;
  }

  const localeManifest = {
    schemaVersion: 1,
    locale,
    totalPhrases: rows.length,
    batchCount: batches.length,
    batchSize: BATCH_SIZE,
    batches: batches.map((bf, idx) => ({
      batchId: `locale-batch-${String(idx + 1).padStart(4, '0')}`,
      file: path.relative(ROOT, bf),
      phraseCount: JSON.parse(fs.readFileSync(bf, 'utf8')).phraseCount,
      status: 'pending-translation'
    })),
    categories: Object.fromEntries(
      [...new Set(rows.map(categorize))].map(cat => [cat, rows.filter(r => categorize(r) === cat).length])
    ),
    createdAt: new Date().toISOString()
  };

  fs.writeFileSync(path.join(localeDir, 'manifest.json'), JSON.stringify(localeManifest, null, 2));

  batchIndex.locales[locale] = {
    totalPhrases: rows.length,
    batchCount: batches.length,
    categories: localeManifest.categories,
    manifestFile: path.relative(ROOT, path.join(localeDir, 'manifest.json'))
  };
  grandTotalBatches += batches.length;

  console.log(`${locale}: ${rows.length} phrases in ${batches.length} batches`);
}

batchIndex.totalBatches = grandTotalBatches;
batchIndex.totalPhrases = grandTotalPhrases;

fs.writeFileSync(path.join(BATCHES_ROOT, 'manifest.json'), JSON.stringify(batchIndex, null, 2));

console.log(`\nTotal: ${grandTotalPhrases} phrases in ${grandTotalBatches} batches across ${LOCALES.length} locales`);
console.log(`Batch output: ${BATCHES_ROOT}`);
console.log('STATUS: Batch preparation complete. No Crowdin API calls made.');
console.log('OWNER ACTION REQUIRED: CROWDIN_PERSONAL_TOKEN for upload/readback/approval.');
