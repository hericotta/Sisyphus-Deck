#!/usr/bin/env node
/**
 * Update coverage matrix to mark completed VI corrections as done.
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const MATRIX_PATH = path.join(ROOT, 'data', 'localization', 'coverage-matrix.json');

const matrix = JSON.parse(fs.readFileSync(MATRIX_PATH, 'utf8'));

// Corrected VI string IDs (13 confirmed defects + 1 potential)
const correctedStringIds = [15117, 15545, 833, 15575, 299, 1123, 1345, 1535, 1775, 1815, 1817, 1889, 145, 25381];

let updated = 0;
for (const row of matrix.matrix) {
  if (row.targetLocale === 'vi' && correctedStringIds.includes(row.phraseId)) {
    row.correctionStatus = 'corrected-approved';
    row.reviewStatus = 'completed-lqa-passed';
    row.needsOwnerAction = false;
    updated += 1;
  }
}

const viCorrected = matrix.matrix.filter(r => r.targetLocale === 'vi' && r.correctionStatus === 'corrected-approved').length;
matrix.grandTotals.corrected = viCorrected;

for (const s of matrix.perLocaleStats) {
  if (s.locale === 'vi') {
    s.corrected = viCorrected;
  }
}

fs.writeFileSync(MATRIX_PATH, JSON.stringify(matrix, null, 2));
console.log(`Updated ${updated} VI correction rows to 'corrected-approved'`);
console.log(`VI corrected count: ${viCorrected}`);
