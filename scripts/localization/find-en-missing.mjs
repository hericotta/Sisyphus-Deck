#!/usr/bin/env node
/**
 * Find en phrases (from prepared batches, not in local TM) that have NO
 * translation in Crowdin yet. Per-string queries are required because the
 * translations list payload omits stringId on this project.
 *
 * Output: data/localization/en-genuinely-missing.json
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const TOKEN = process.env.CROWDIN_PERSONAL_TOKEN || '';
const BASE = 'https://api.crowdin.com/api/v2/projects/950551';

if (!TOKEN) { console.error('token required'); process.exit(1); }

// Load en TM
const tmKeys = new Set(), tmTexts = new Set();
const tmPath = path.join(ROOT, 'data', 'localization', 'intelligence', 'translation-memory', 'en.jsonl');
for (const line of fs.readFileSync(tmPath, 'utf8').split('\n').filter(Boolean)) {
  try { const e = JSON.parse(line); if (e.sourceKey) tmKeys.add(e.sourceKey); if (e.source) tmTexts.add(e.source); } catch {}
}

// Collect candidates (unique by phraseId)
const byId = new Map();
for (let n = 1; n <= 54; n++) {
  const f = path.join(ROOT, 'data', 'localization', 'batches', 'en', `batch-${String(n).padStart(4, '0')}.json`);
  if (!fs.existsSync(f)) continue;
  const b = JSON.parse(fs.readFileSync(f, 'utf8'));
  for (const p of b.phrases) {
    if (!tmKeys.has(p.sourceKey) && !tmTexts.has(p.sourceText)) {
      byId.set(p.phraseId, { phraseId: p.phraseId, sourceKey: p.sourceKey, sourceText: p.sourceText, sourceFile: p.sourceFile });
    }
  }
}
const candidates = [...byId.values()];
console.log(`candidates: ${candidates.length}`);

async function api(pathname, attempt = 0) {
  let r;
  try {
    r = await fetch(BASE + pathname, { headers: { authorization: 'Bearer ' + TOKEN, accept: 'application/json' } });
  } catch (e) {
    if (attempt < 3) { await new Promise(x => setTimeout(x, 1000 * 2 ** attempt)); return api(pathname, attempt + 1); }
    throw e;
  }
  if ((r.status === 429 || r.status >= 502) && attempt < 3) {
    await new Promise(x => setTimeout(x, 2000 * 2 ** attempt));
    return api(pathname, attempt + 1);
  }
  const raw = await r.text();
  let p = null;
  if (raw) { try { p = JSON.parse(raw); } catch {} }
  if (!r.ok) throw new Error('API ' + pathname + ' HTTP ' + r.status);
  return p;
}

const startIdx = Number(process.argv[2] || 0);
const endIdx = Number(process.argv[3] || candidates.length);
const slice = candidates.slice(startIdx, endIdx);
console.log(`range ${startIdx}-${endIdx} of ${candidates.length}`);
const missing = [];
let checked = 0;
const out = path.join(ROOT, 'data', 'localization', startIdx > 0 ? 'en-genuinely-missing-tail.json' : 'en-genuinely-missing.json');
for (const c of slice) {
  const t = await api('/translations?stringId=' + c.phraseId + '&languageId=en');
  const items = (t.data ?? []).map(x => x.data ?? x);
  const has = items.some(x => typeof x.text === 'string' && x.text.trim() !== '');
  if (!has) missing.push(c);
  checked++;
  if (checked % 200 === 0) {
    console.log(`checked ${checked}/${slice.length}, missing so far: ${missing.length}`);
    fs.writeFileSync(out, JSON.stringify(missing, null, 2));
  }
}

fs.writeFileSync(out, JSON.stringify(missing, null, 2));
console.log(`DONE: ${missing.length} genuinely missing en phrases -> ${out}`);
