#!/usr/bin/env node
/** Fix string 4119 (en): replace corrupted assembled text (missing 4121 segment)
 *  in translation 34913 with the correct assembly, verify readback. */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const TOKEN = process.env.CROWDIN_PERSONAL_TOKEN || '';
const BASE = 'https://api.crowdin.com/api/v2/projects/950551';
if (!TOKEN) { console.error('token required'); process.exit(1); }

// Extract map definitions from uploader source and evaluate locally.
const src = fs.readFileSync(path.join(ROOT, 'scripts/localization/upload-en-missing.mjs'), 'utf8');
const start = src.indexOf('const EN_MAP = {');
const end = src.indexOf('function translate(');
if (start < 0 || end < 0) { console.error('map region not found'); process.exit(1); }
const region = src.slice(start, end);
const sandbox = {};
const fn = new Function('sandbox', region + '\n;return {EN_ID_MAP, EN_MAP, EN_MAP2};');
const { EN_ID_MAP } = fn(sandbox);
const correct4119 = EN_ID_MAP[4119];
const text4121 = EN_ID_MAP[4121];
if (!correct4119 || !text4121) { console.error('assembly incomplete', { has4119: !!correct4119, has4121: !!text4121 }); process.exit(1); }
if (correct4119.includes('undefined')) { console.error('assembly still contains undefined'); process.exit(1); }
const han = /[\u3400-\u9fff]/.test(correct4119);
console.log('4119 correct text len:', correct4119.length, 'han:', han, 'starts:', JSON.stringify(correct4119.slice(0, 60)));
if (han) { console.error('Han in assembled text, aborting'); process.exit(1); }

async function api(pathname, { method = 'GET', body } = {}, attempt = 0) {
  let r;
  try {
    r = await fetch(BASE + pathname, {
      method,
      headers: { authorization: 'Bearer ' + TOKEN, accept: 'application/json', 'content-type': 'application/json', 'user-agent': 'ZeroERA-EN-Fix' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) })
    });
  } catch (e) {
    if (attempt < 3) { await new Promise(x => setTimeout(x, 1000 * 2 ** attempt)); return api(pathname, { method, body }, attempt + 1); }
    throw e;
  }
  if ((r.status === 429 || r.status >= 502) && attempt < 3) {
    await new Promise(x => setTimeout(x, 2000 * 2 ** attempt));
    return api(pathname, { method, body }, attempt + 1);
  }
  const raw = await r.text();
  let p = null;
  if (raw) { try { p = JSON.parse(raw); } catch {} }
  if (!r.ok) throw new Error(method + ' ' + pathname + ' HTTP ' + r.status + ': ' + raw.slice(0, 200));
  return p;
}

// PATCH translation 34913 (string 4119, en)
const TID = 34913;
await api('/translations', { method: 'PATCH', body: [{ op: 'replace', path: '/' + TID, value: { text: correct4119 } }] });
console.log('PATCH done');
const got = await api('/translations/' + TID);
const gt = got.data ?? got;
console.log('readback len:', (gt.text || '').length, 'matches:', gt.text === correct4119, 'starts:', JSON.stringify((gt.text || '').slice(0, 60)));
const appr = await api('/approvals?translationId=' + TID);
const approvals = (appr.data ?? []).map(x => x.data ?? x);
console.log('approvals:', approvals.map(a => a.id).join(',') || '(none)');
console.log(gt.text === correct4119 ? 'FIX VERIFIED' : 'FIX FAILED - MISMATCH');
