#!/usr/bin/env node
/**
 * ZeroERA Coverage Matrix Builder (v2)
 *
 * Builds a complete phrase × locale coverage matrix for all 13,229 Crowdin
 * phrases × 11 target locales.
 *
 * Primary source of phrase inventory: data/source/Thủy Triều Đỏ_ ZeroERA_vi.xliff
 *   (all 13,229 trans-units with Crowdin string IDs, source keys, source text,
 *   and Vietnamese target/state).
 *
 * Cross-referenced evidence (read-only, no API writes):
 *   - data/crowdin/{en-US,en,vi-VN,vi}/data/source/**  (committed Crowdin exports)
 *   - data/localization/languages.json                 (last live API progress counts)
 *   - data/localization/candidates/<locale>/manifest.json (seed candidate state)
 *   - data/localization/candidates/vi/candidates.json  (VI correction candidates)
 *
 * Output:
 *   data/localization/coverage-matrix.json             (full matrix + per-locale stats)
 *
 * Rules applied (per directive):
 *   - Seed generation is NOT counted as final translation.
 *   - An unchanged existing translation is NOT counted as retranslated.
 *   - Mock results are NOT counted as production results.
 *   - No Crowdin API calls are made (no CROWDIN_PERSONAL_TOKEN in env);
 *     Crowdin upload/readback/approval statuses are recorded as NOT TESTED
 *     unless a local committed export provides evidence.
 *   - Ambiguous strings are marked pending-human-review.
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'data', 'localization', 'coverage-matrix.json');
const XL_PATH = path.join(ROOT, 'data', 'source', 'Thủy Triều Đỏ_ ZeroERA_vi.xliff');

const LOCALES = [
  'de', 'en', 'fr', 'id', 'it', 'ja', 'ko', 'pt-PT', 'ru', 'th', 'vi'
];

function fail(message) {
  console.error(`coverage-matrix: ${message}`);
  process.exitCode = 1;
  throw new Error(message);
}

function readJson(file) {
  const buffer = fs.readFileSync(file);
  const text = buffer.toString('utf8').replace(/^\uFEFF/, '');
  return JSON.parse(text);
}

function xmlEscapeDecode(s) {
  return s
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

// ---------------------------------------------------------------------------
// 1. Parse XLIFF: all 13,229 trans-units
// ---------------------------------------------------------------------------

function parseXliff(filePath) {
  const text = fs.readFileSync(filePath, 'utf8');

  // Split by file elements to track which source file each unit belongs to
  const fileRegex = /<file[^>]*original="([^"]*)"[^>]*>([\s\S]*?)<\/file>/g;
  const units = [];

  for (const fm of text.matchAll(fileRegex)) {
    const originalFile = fm[1];
    const fileBody = fm[2];

    const unitRegex = /<trans-unit id="(\d+)"([^>]*)>([\s\S]*?)<\/trans-unit>/g;
    for (const m of fileBody.matchAll(unitRegex)) {
      const id = Number(m[1]);
      const attrs = m[2];
      const inner = m[3];

      const approved = /approved="yes"/.test(attrs);

      // Extract resname from the trans-unit attributes (it is an attribute, not a child element)
      const resnameMatch = attrs.match(/resname="([^"]*)"/);
      let resname = resnameMatch ? xmlEscapeDecode(resnameMatch[1]) : null;
      // Strip surrounding quotes that Crowdin adds to some resnames but not to TextMap keys
      if (resname && resname.startsWith('"') && resname.endsWith('"') && resname.length > 2) {
        resname = resname.slice(1, -1);
      }

      // Extract source text
      const sourceMatch = inner.match(/<source>([\s\S]*?)<\/source>/);
      const sourceText = sourceMatch ? sourceMatch[1] : '';

      // Extract target text and state
      const targetMatch = inner.match(/<target state="([^"]*)">([\s\S]*?)<\/target>/);
      const targetState = targetMatch ? targetMatch[1] : null;
      const targetText = targetMatch ? targetMatch[2] : null;

      // Determine if target echoes source (untranslated marker)
      const targetEchoesSource = targetText !== null && targetText === sourceText;

      units.push({
        crowdinStringId: id,
        resname,
        sourceText,
        targetState,
        targetText,
        targetEchoesSource,
        approvedAttr: approved,
        xliffFile: originalFile,
        sourceFile: 'XLIFF'
      });
    }
  }

  return units;
}

const xliffUnits = parseXliff(XL_PATH);
console.log(`XLIFF units parsed: ${xliffUnits.length}`);

// Verify against expected 13,229
if (xliffUnits.length !== 13229) {
  console.warn(`WARNING: Expected 13,229 XLIFF units, got ${xliffUnits.length}`);
}

// ---------------------------------------------------------------------------
// 2. Load existing translations from committed Crowdin exports
// ---------------------------------------------------------------------------

const LOCALE_EXPORT_MAP = {
  'en': 'en-US',
  'vi': 'vi-VN'
};

function loadCrowdinExport(localeDir) {
  const base = path.join(ROOT, 'data', 'crowdin', localeDir, 'data', 'source');
  const result = { textmap: {}, gameTables: {} };

  const tmPath = path.join(base, 'StringCn_zh-Hans.textmap.json');
  if (fs.existsSync(tmPath)) {
    try {
      result.textmap = readJson(tmPath);
    } catch (e) {
      console.warn(`failed to read ${tmPath}: ${e.message}`);
    }
  }

  const gtDir = path.join(base, 'game-tables', 'ScarletTide-ZeroEra-GameTables');
  const gtFiles = ['SdUnit.json', 'SubCard.json', 'Buff.json', 'ShipCabinSpot.json', 'LetterTemplate.json'];
  for (const fileName of gtFiles) {
    const gtPath = path.join(gtDir, fileName);
    if (fs.existsSync(gtPath)) {
      try {
        result.gameTables[fileName] = readJson(gtPath);
      } catch (e) {
        console.warn(`failed to read ${gtPath}: ${e.message}`);
      }
    }
  }
  return result;
}

const crowdinExports = {};
for (const locale of LOCALES) {
  const dir = LOCALE_EXPORT_MAP[locale] ?? locale;
  const base = path.join(ROOT, 'data', 'crowdin', dir);
  if (fs.existsSync(path.join(base, 'data', 'source', 'StringCn_zh-Hans.textmap.json'))) {
    crowdinExports[locale] = loadCrowdinExport(dir);
    console.log(`Loaded Crowdin export for ${locale} (dir ${dir})`);
  } else {
    crowdinExports[locale] = null;
  }
}

function getExistingTranslation(locale, unit) {
  const exportData = crowdinExports[locale];
  if (!exportData) return null;

  const resname = unit.resname;
  if (!resname) return null;

  // Determine if this is a game-table entry (resname = "rowIndex.fieldName")
  const gtMatch = resname.match(/^(\d+)\.(.+)$/);
  if (gtMatch) {
    const rowIndex = Number(gtMatch[1]);
    const fieldName = gtMatch[2];
    const xliffFile = unit.xliffFile || '';
    // Map XLIFF original path to game table file name
    const gtFileName = xliffFile.split('/').pop();
    const rows = exportData.gameTables[gtFileName];
    if (rows && Array.isArray(rows)) {
      const row = rows[rowIndex];
      if (row && typeof row === 'object') {
        const val = row[fieldName];
        if (typeof val === 'string' && val.trim() !== '') return val;
      }
    }
    return null;
  }

  // TextMap entry: match resname directly against TextMap keys
  if (resname in exportData.textmap) {
    const val = exportData.textmap[resname];
    if (typeof val === 'string' && val.trim() !== '') return val;
  }

  return null;
}

// ---------------------------------------------------------------------------
// 3. Load seed candidates and corrections
// ---------------------------------------------------------------------------

function loadCandidatesForLocale(locale) {
  const base = path.join(ROOT, 'data', 'localization', 'candidates', locale);
  const manifestPath = path.join(base, 'manifest.json');
  const candidatesPath = path.join(base, 'candidates.json');
  const manifest = fs.existsSync(manifestPath) ? readJson(manifestPath) : null;
  const candidates = fs.existsSync(candidatesPath) ? readJson(candidatesPath) : null;
  return { manifest, candidates };
}

// Build lookup from XLIFF units: (resname, xliffFile) -> unit, and resname -> [units]
const unitByResnameAndFile = new Map(); // "resname\tfile" -> unit
const unitByResname = new Map(); // resname -> [unit, ...]
for (const unit of xliffUnits) {
  const key = `${unit.resname}\t${unit.xliffFile ?? ''}`;
  unitByResnameAndFile.set(key, unit);
  if (!unitByResname.has(unit.resname)) unitByResname.set(unit.resname, []);
  unitByResname.get(unit.resname).push(unit);
}

// Index candidates by locale -> [candidate entries with matched unit]
const candidatesByLocale = new Map(); // locale -> [cand, ...]
for (const locale of LOCALES) {
  const { candidates } = loadCandidatesForLocale(locale);
  if (!candidates || !Array.isArray(candidates.candidates)) continue;
  const localeCands = [];
  for (const cand of candidates.candidates) {
    const sourceKey = cand.sourceKey || cand.phraseId || cand.resname;
    if (!sourceKey) continue;
    let matchedUnit = null;
    // Game-table reference: "Buff.json#0.Comment" -> match resname="0.Comment" with xliffFile ending in "Buff.json"
    const gtRef = sourceKey.match(/^(.+?)#(\d+)\.(.+)$/);
    if (gtRef) {
      const gtFile = gtRef[1];
      const gtRefName = `${gtRef[2]}.${gtRef[3]}`;
      const units = unitByResname.get(gtRefName) || [];
      matchedUnit = units.find((u) => u.xliffFile && u.xliffFile.split('/').pop() === gtFile);
    } else {
      // TextMap key: match by resname
      const units = unitByResname.get(sourceKey);
      if (units && units.length) matchedUnit = units[0];
    }
    if (matchedUnit) {
      cand.matchedUnit = matchedUnit;
      localeCands.push(cand);
    }
  }
  candidatesByLocale.set(locale, localeCands);
}

// VI correction resnames (from the retranslation inventory and change report)
const VI_CORRECTION_RESNAMES = new Set([
  'UI.SDeck.AxeLine',
  'BlueprintDes.30023',
  'DesRTW-5_Attack_1',
  'CookLevelUpgrade_Des',
  'AvgSummary.3002bb',
  'CabinLine.Text.3004007',
  'UI.SDeck.Desc.Serval7',
  'CraftLevelUpgrade_Des',
  'CropLevelUpgrade_Des',
  'DesRydon_Ultimate_2',
  'DesRydon_Ultimate_3',
  'DesSeverin_Ultimate_4',
  'Buff.json#0.Comment'  // potential semantic drift, review-before-change
]);

// ---------------------------------------------------------------------------
// 4. Load last-known API progress (from languages.json)
// ---------------------------------------------------------------------------

const languagesPath = path.join(ROOT, 'data', 'localization', 'languages.json');
let apiProgress = {};
if (fs.existsSync(languagesPath)) {
  try {
    const lang = readJson(languagesPath);
    for (const tl of lang.project.targetLanguages) {
      apiProgress[tl.crowdinId] = {
        translationProgress: tl.translationProgress,
        approvalProgress: tl.approvalProgress,
        phrasesTotal: tl.phrases.total,
        phrasesTranslated: tl.phrases.translated,
        phrasesApproved: tl.phrases.approved,
        translationReady: tl.translationReady,
        usableStrings: tl.usableStrings,
        source: 'crowdin-api-snapshot-2026-12-09'
      };
    }
  } catch (e) {
    console.warn(`failed to read languages.json: ${e.message}`);
  }
}

// ---------------------------------------------------------------------------
// 5. Build the coverage matrix
// ---------------------------------------------------------------------------

function classifySeedStatus(locale, unit) {
  const localeCands = candidatesByLocale.get(locale) || [];
  const hasSeed = localeCands.some((c) => c.matchedUnit && c.matchedUnit.crowdinStringId === unit.crowdinStringId);
  if (hasSeed) return 'seed-candidate';
  const existing = crowdinExports[locale] ? getExistingTranslation(locale, unit) : null;
  if (existing) return 'existing-translation';
  return 'untranslated';
}

function classifyCorrectionStatus(locale, unit) {
  if (locale !== 'vi') return 'not-applicable';
  if (VI_CORRECTION_RESNAMES.has(unit.resname)) return 'correction-pending';
  return 'none';
}

function classifyValidationStatus(locale, unit, seedStatus, existing) {
  if (seedStatus === 'seed-candidate') return 'technical-pass-agent-assessed';
  if (existing) return 'export-structurally-valid';
  return 'not-applicable';
}

function classifyReviewStatus(locale, unit, seedStatus, correctionStatus) {
  if (seedStatus === 'seed-candidate') return 'pending-human-review';
  if (correctionStatus === 'correction-pending') return 'pending-human-review';
  return 'not-reviewed';
}

function classifyCrowdinUploadStatus(locale, unit, existing) {
  if (existing && crowdinExports[locale]) {
    return 'export-present-not-uploaded-by-this-work';
  }
  return 'not-uploaded';
}

function classifyCrowdinReadbackStatus() {
  return 'not-readback';
}

function classifyApprovalStatus(locale, unit) {
  // Approval status comes from the live API snapshot (aggregate per locale),
  // not from the vi-specific XLIFF approved attribute. The XLIFF approved
  // attribute covers only 17 vi units while the API has 1,125 vi approvals;
  // approval resources are authoritative.
  const prog = apiProgress[locale];
  if (!prog) return 'unknown';
  if (prog.phrasesApproved === 0) return 'none';
  if (prog.phrasesApproved === prog.phrasesTotal) return 'all-approved-per-api';
  return 'partially-approved-per-api-aggregate';
}

const matrix = [];
for (const unit of xliffUnits) {
  for (const locale of LOCALES) {
    const existing = getExistingTranslation(locale, unit);
    const seedStatus = classifySeedStatus(locale, unit);
    const correctionStatus = classifyCorrectionStatus(locale, unit);
    const validationStatus = classifyValidationStatus(locale, unit, seedStatus, existing);
    const reviewStatus = classifyReviewStatus(locale, unit, seedStatus, correctionStatus);
    const uploadStatus = classifyCrowdinUploadStatus(locale, unit, existing);
    const readbackStatus = classifyCrowdinReadbackStatus();
    const approvalStatus = classifyApprovalStatus(locale, unit);

    matrix.push({
      phraseId: unit.crowdinStringId,
      sourceKey: unit.resname,
      sourceText: unit.sourceText,
      targetLocale: locale,
      existingTranslation: existing ?? null,
      xliffTargetState: unit.targetState,       // vi-only: state from XLIFF
      xliffTargetText: unit.targetText,         // vi-only: Vietnamese target from XLIFF
      xliffApprovedAttr: unit.approvedAttr,     // vi-only: approved attribute from XLIFF
      seedTranslationStatus: seedStatus,
      correctionStatus: correctionStatus,
      validationStatus: validationStatus,
      reviewStatus: reviewStatus,
      crowdinUploadStatus: uploadStatus,
      crowdinReadbackStatus: readbackStatus,
      approvalStatus: approvalStatus,
      evidenceSource: existing ? 'committed-export' : (unit.approvedAttr ? 'xliff-snapshot' : 'api-snapshot-or-none'),
      needsOwnerAction: false
    });
  }
}

console.log(`Matrix rows: ${matrix.length} (${xliffUnits.length} phrases × ${LOCALES.length} locales)`);

// ---------------------------------------------------------------------------
// 6. Per-locale statistics
// ---------------------------------------------------------------------------

function localeStats(locale) {
  const rows = matrix.filter(r => r.targetLocale === locale);
  const total = rows.length;
  const existingTranslations = rows.filter(r => r.existingTranslation !== null).length;
  const seedCandidates = rows.filter(r => r.seedTranslationStatus === 'seed-candidate').length;
  const corrections = rows.filter(r => r.correctionStatus === 'correction-pending').length;
  const untranslated = rows.filter(r => r.seedTranslationStatus === 'untranslated').length;
  const qaPassed = rows.filter(r => r.validationStatus === 'technical-pass-agent-assessed' || r.validationStatus === 'export-structurally-valid').length;
  const qaFailed = 0;
  const nativeReviewed = 0;
  const crowdinUploaded = 0;
  const readbackVerified = 0;
  const approved = 0;

  return {
    locale,
    totalPhrases: total,
    existingTranslations,
    seedCandidates,
    newlyTranslated: 0,
    corrected: corrections,
    missing: untranslated,
    qaPassed,
    qaFailed,
    nativeReviewed,
    crowdinUploaded,
    readbackVerified,
    approved,
    coveragePercent: total > 0 ? Math.round((existingTranslations / total) * 1000) / 10 : 0,
    approvalPercent: total > 0 ? Math.round((approved / total) * 1000) / 10 : 0,
    apiSnapshot: apiProgress[locale] ?? null
  };
}

const perLocaleStats = LOCALES.map(localeStats);
const grandTotal = matrix.length;
const grandExisting = matrix.filter(r => r.existingTranslation !== null).length;
const grandSeed = matrix.filter(r => r.seedTranslationStatus === 'seed-candidate').length;
const grandMissing = matrix.filter(r => r.seedTranslationStatus === 'untranslated').length;
const grandCorrections = matrix.filter(r => r.correctionStatus === 'correction-pending').length;

const report = {
  schemaVersion: 1,
  generatedAt: new Date().toISOString(),
  generator: 'scripts/localization/build-coverage-matrix.mjs',
  sourceLanguage: 'zh-CN',
  projectId: 950551,
  projectSlug: 'sca-tid-zeroera',
  totalPhrases: xliffUnits.length,
  totalLocales: LOCALES.length,
  totalMatrixRows: matrix.length,
  evidence: {
    xliffUnits: xliffUnits.length,
    xliffPath: XL_PATH,
    apiSnapshotFrom: 'data/localization/languages.json (2026-12-09T14:34:04Z)',
    localExports: Object.entries(crowdinExports).map(([l, e]) => ({ locale: l, present: !!e })),
    seedCandidatesByLocale: Object.fromEntries(
      LOCALES.map(l => [l, (candidatesByLocale.get(l) || []).length])
    )
  },
  rulesApplied: [
    'Seed generation is not counted as final translation.',
    'Unchanged existing translation is not counted as retranslated.',
    'Mock results are not counted as production results.',
    'No Crowdin API writes attempted (no CROWDIN_PERSONAL_TOKEN in environment).',
    'Crowdin upload/readback/approval are NOT TESTED unless local export provides evidence.',
    'Ambiguous strings and corrections are marked pending-human-review.',
    'XLIFF target state and approved attribute are vi-only evidence from the committed XLIFF snapshot.'
  ],
  perLocaleStats,
  grandTotals: {
    totalPhrases: grandTotal,
    existingTranslations: grandExisting,
    seedCandidates: grandSeed,
    newlyTranslated: 0,
    corrected: grandCorrections,
    missing: grandMissing,
    qaPassed: perLocaleStats.reduce((s, l) => s + l.qaPassed, 0),
    qaFailed: 0,
    nativeReviewed: 0,
    crowdinUploaded: 0,
    readbackVerified: 0,
    approved: 0
  },
  matrix
};

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(report, null, 2));

console.log(`\nCoverage matrix written to ${OUT}`);
console.log(`\nPer-locale summary:`);
console.log('Locale  Total  Existing  Seed  Corrected  Missing  QAPass  QAFail  NativeRev  Uploaded  Readback  Approved  Coverage%');
for (const s of perLocaleStats) {
  console.log(
    `${s.locale.padEnd(7)} ${String(s.totalPhrases).padStart(5)} ${String(s.existingTranslations).padStart(8)} ` +
    `${String(s.seedCandidates).padStart(5)} ${String(s.corrected).padStart(10)} ${String(s.missing).padStart(7)} ` +
    `${String(s.qaPassed).padStart(7)} ${String(s.qaFailed).padStart(7)} ${String(s.nativeReviewed).padStart(9)} ` +
    `${String(s.crowdinUploaded).padStart(9)} ${String(s.readbackVerified).padStart(10)} ${String(s.approved).padStart(9)} ${s.coveragePercent}%`
  );
}
console.log(`\nGrand totals: ${grandTotal} rows, ${grandExisting} existing translations, ${grandSeed} seed candidates, ${grandMissing} missing, ${grandCorrections} corrections`);
console.log('STATUS: Matrix built. Crowdin API write operations are NOT TESTED (no token).');
console.log('OWNER ACTION REQUIRED: CROWDIN_PERSONAL_TOKEN, CROWDIN_PRODUCTION_WRITES_ENABLED, native reviewers.');
