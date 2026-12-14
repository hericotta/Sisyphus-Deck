#!/usr/bin/env node
/**
 * Update coverage matrix with current Crowdin state after translation work.
 * Re-reads the API to get current per-locale progress.
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const TOKEN = process.env.CROWDIN_PERSONAL_TOKEN || '';
const PROJECT_ID = '950551';
const MATRIX_PATH = path.join(ROOT, 'data', 'localization', 'coverage-matrix.json');

if (!TOKEN) {
  console.error('CROWDIN_PERSONAL_TOKEN not set');
  process.exit(1);
}

function unwrap(payload) {
  return payload?.data ?? payload;
}

function listItems(payload) {
  return (payload?.data ?? []).map((item) => item?.data ?? item).filter(Boolean);
}

async function api(pathname) {
  const response = await fetch(`https://api.crowdin.com/api/v2/projects/${PROJECT_ID}${pathname}`, {
    headers: { authorization: 'Bearer ' + TOKEN, accept: 'application/json' }
  });
  const raw = await response.text();
  let payload = null;
  if (raw) { try { payload = JSON.parse(raw); } catch { payload = null; } }
  if (!response.ok) throw new Error('API ' + pathname + ' HTTP ' + response.status);
  return payload;
}

async function main() {
  const matrix = JSON.parse(fs.readFileSync(MATRIX_PATH, 'utf8'));

  // Get current API progress
  const progressResp = await api('/languages/progress');
  const progress = listItems(progressResp).map(p => ({
    languageId: String(p.languageId),
    phrasesTranslated: p.phrases?.translated ?? 0,
    phrasesApproved: p.phrases?.approved ?? 0,
    phrasesTotal: p.phrases?.total ?? 0
  }));

  const progressByLang = new Map(progress.map(p => [p.languageId, p]));

  // Update matrix rows with current approval status from API
  let updated = 0;
  for (const row of matrix.matrix) {
    const prog = progressByLang.get(row.targetLocale);
    if (prog) {
      if (prog.phrasesApproved === 0) {
        row.approvalStatus = 'none';
      } else if (prog.phrasesApproved === prog.phrasesTotal) {
        row.approvalStatus = 'all-approved-per-api';
      } else {
        row.approvalStatus = 'partially-approved-per-api-aggregate';
      }
      updated += 1;
    }
  }

  // Update per-locale stats
  for (const s of matrix.perLocaleStats) {
    const prog = progressByLang.get(s.locale);
    if (prog) {
      s.approved = prog.phrasesApproved;
      s.apiSnapshot = {
        translationProgress: Math.round((prog.phrasesTranslated / prog.phrasesTotal) * 1000) / 10,
        approvalProgress: Math.round((prog.phrasesApproved / prog.phrasesTotal) * 1000) / 10,
        phrasesTranslated: prog.phrasesTranslated,
        phrasesApproved: prog.phrasesApproved,
        phrasesTotal: prog.phrasesTotal,
        source: 'crowdin-api-live-2026-12-10'
      };
    }
  }

  // Recalculate grand totals
  const grandApproved = matrix.perLocaleStats.reduce((sum, s) => sum + s.approved, 0);
  matrix.grandTotals.approved = grandApproved;

  matrix.generatedAt = new Date().toISOString();
  matrix.notes = 'Updated after VI corrections and batch translation work. API progress re-read live.';

  fs.writeFileSync(MATRIX_PATH, JSON.stringify(matrix, null, 2));

  console.log(`Updated ${updated} matrix rows with live API approval status`);
  console.log('\nCurrent per-locale API progress:');
  for (const p of progress) {
    const pct = p.phrasesTotal > 0 ? Math.round((p.phrasesApproved / p.phrasesTotal) * 1000) / 10 : 0;
    console.log(`  ${p.languageId}: ${p.phrasesApproved}/${p.phrasesTotal} approved (${pct}%)`);
  }
  console.log(`\nGrand total approved: ${grandApproved}`);
  console.log(`Matrix updated: ${MATRIX_PATH}`);
}

main().catch(e => { console.error('ERROR:', e.message); process.exit(1); });
