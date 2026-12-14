#!/usr/bin/env node
/** Align en hero names to Vietnamese canonical names (owner-directed retranslation).
 * For each: PATCH text, readback-verify exact, approve (create approval resource),
 * verify approval exists. Источник: vi names from normalized characters.json. */
import fs from 'node:fs';

const TOKEN = process.env.CROWDIN_PERSONAL_TOKEN || '';
const BASE = 'https://api.crowdin.com/api/v2/projects/950551';
if (!TOKEN) { console.error('token required'); process.exit(1); }

// [stringId, translationId, heroKey, currentEn, newEn (vi-based)]
const FIXES = [
  [4703, 5859, 'Heroname.3001', 'Ridon', 'Rydon'],
  [4707, 5863, 'Heroname.3003', 'Pie', 'Piece'],
  [4709, 5865, 'Heroname.3004', 'Medical 5', 'RTW-5'],
  [4711, 5867, 'Heroname.3005', 'Defence 3', 'RPW-3'],
  [4713, 5869, 'Heroname.3006', 'Andoni', 'Anthony'],
  [4715, 5871, 'Heroname.3007', 'odd day', 'Oday'],
  [4717, 5873, 'Heroname.4001', 'Sovar', 'Serval'],
  [4719, 5875, 'Heroname.4002', 'Opule', 'Opray'],
  [4721, 5877, 'Heroname.4003', 'Miniter', 'Heming'],
  [4723, 5879, 'Heroname.4004', 'Streaming', 'Liufeng'],
  [4725, 5881, 'Heroname.4005', 'Lemmon', 'Laimont'],
  [4727, 5883, 'Heroname.4006', 'Boya', 'Joshua'],
  [4733, 5889, 'Heroname.5001', 'zero', 'Zero'],
  [4735, 5891, 'Heroname.5002', 'Liquidation', 'Fang'],
  [4737, 5893, 'Heroname.5003', 'Sachig', 'Sacador'],
  [4739, 5895, 'Heroname.5004', 'West Willin', 'Severin'],
  [4741, 5897, 'Heroname.5005', 'Scorpion', 'Paracel'],
  [4745, 5901, 'Heroname.5007', 'Scratch', 'Ricochet'],
  [4751, 5907, 'Heroname.5010', 'Cowielo', 'Coviello'],
  [4753, 5909, 'Heroname.5011', 'Micollo', 'Mikololo'],
];

async function api(pathname, { method = 'GET', body } = {}, attempt = 0) {
  let r;
  try {
    r = await fetch(BASE + pathname, {
      method,
      headers: { authorization: 'Bearer ' + TOKEN, accept: 'application/json', 'content-type': 'application/json', 'user-agent': 'ZeroERA-Name-Fix' },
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
  if (!r.ok) throw new Error(method + ' ' + pathname + ' HTTP ' + r.status + ': ' + raw.slice(0, 150));
  return p;
}

const results = [];
for (const [stringId, tid, key, cur, neu] of FIXES) {
  const rec = { stringId, translationId: tid, key, from: cur, to: neu, status: 'pending' };
  try {
    const before = await api('/translations/' + tid);
    const bText = (before.data ?? before).text;
    if (bText !== cur) { rec.status = 'skip-current-mismatch:' + JSON.stringify(bText); results.push(rec); continue; }
    await api('/translations', { method: 'PATCH', body: [{ op: 'replace', path: '/' + tid, value: { text: neu } }] });
    const after = await api('/translations/' + tid);
    const aText = (after.data ?? after).text;
    if (aText !== neu) { rec.status = 'readback-mismatch'; results.push(rec); continue; }
    // approve if no active approval
    const appr = await api('/approvals?translationId=' + tid);
    const approvals = (appr.data ?? []).map(x => x.data ?? x);
    const active = approvals.find(a => !['disapproved', 'rejected'].includes(String(a.approvalStatus ?? '').toLowerCase()));
    let aid = active?.id;
    if (!aid) {
      const created = await api('/approvals', { method: 'POST', body: { translationId: Number(tid) } });
      aid = (created.data ?? created).id;
    }
    // verify approval resource exists
    const verify = await api('/approvals?translationId=' + tid);
    const vlist = (verify.data ?? []).map(x => x.data ?? x);
    rec.approvalId = aid;
    rec.status = vlist.some(a => String(a.id) === String(aid)) ? 'ok' : 'approval-unverified';
  } catch (e) {
    rec.status = 'error: ' + e.message.slice(0, 120);
  }
  console.log(key, rec.from, '->', rec.to, ':', rec.status);
  results.push(rec);
}
fs.writeFileSync('data/localization/en-name-fixes-report.json', JSON.stringify(results, null, 2));
console.log('done:', results.filter(r => r.status === 'ok').length + '/' + results.length);
