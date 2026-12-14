#!/usr/bin/env node
/** Retranslate en skill names (machine-garbled pre-translations) using vi-name
 * semantics + HoYoverse-style short Title Case names. PATCH + readback + approve. */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const TOKEN = process.env.CROWDIN_PERSONAL_TOKEN || '';
const BASE = 'https://api.crowdin.com/api/v2/projects/950551';
if (!TOKEN) { console.error('token required'); process.exit(1); }

const EN_SKILL_NAMES = {
  'NameAXE_Attack_1': 'War Axe Chop',
  'NameAXE_Attack_2': "Hero's Entrance",
  'NameAXE_Ultimate': 'Tremble in Fear!',
  'NameAXE_Ultimate_1': 'Encore',
  'NameAXE_Ultimate_2': 'Power Chord',
  'NameAXE_Ultimate_3': 'Stadium Cheer',
  'NameAXE_Ultimate_4': 'Thunder Solo',
  'NameAXE_Ultimate_5': 'Justice Undefeated',
  'NameAndoni_Attack_1': 'Casual Slash',
  'NameAndoni_Attack_2': 'Utility Pack',
  'NameAndoni_Ultimate': "This Order's Mine!",
  'NameAndoni_Ultimate_1': 'Rush Order',
  'NameAndoni_Ultimate_2': 'Commission',
  'NameAndoni_Ultimate_3': "I've Got It All",
  'NameAndoni_Ultimate_4': 'Cashback',
  'NameAndoni_Ultimate_5': 'Gold Medal Fixer',
  'NameCoviello_Attack_1': 'Silver Ball',
  'NameCoviello_Attack_2': 'Carnival Acrobatics',
  'NameCoviello_Ultimate': 'Finale Carnival',
  'NameCoviello_Ultimate_1': "This Show's Fee Isn't Cheap",
  'NameCoviello_Ultimate_2': 'Return to Stage',
  'NameCoviello_Ultimate_3': 'Thunderous Applause',
  'NameCoviello_Ultimate_4': 'Color Ball Chain',
  'NameCoviello_Ultimate_5': 'Grand Finale',
  'NameCoviello_Ultimate_6': 'Happy Reunion Ending',
  'NameFang_Attack_1': 'Gleaming Claw',
  'NameFang_Attack_2': 'Severed Traces',
  'NameFang_Ultimate': 'Overgrown Wastes',
  'NameFang_Ultimate_1': 'Overgrown Wastes: Endurance',
  'NameFang_Ultimate_2': 'Overgrown Wastes: The Hunt',
  'NameFang_Ultimate_3': 'Overgrown Wastes: Ambush',
  'NameFang_Ultimate_4': 'Overgrown Wastes: Fury',
  'NameFang_Ultimate_5': 'Overgrown Wastes: Devour',
  'NameHeming_Attack_1': 'Anesthetic Needle',
  'NameHeming_Attack_2': 'First Aid Kit',
  'NameHeming_Ultimate': 'Healing Drone',
  'NameHeming_Ultimate_1': 'Intensive Healing',
  'NameHeming_Ultimate_2': 'Follow-Up Care',
  'NameHeming_Ultimate_3': 'Consultation',
  'NameHeming_Ultimate_4': 'Protective Membrane',
  'NameHeming_Ultimate_5': 'Healing Hands',
  'NameIgna_Attack_1': "Daimo's Fog",
  'NameIgna_Attack_1 ': 'Sorcery Strike',
  'NameIgna_Attack_2': 'Mischief Trap',
  'NameIgna_Ultimate': 'Judgment of Light',
  'NameIgna_Ultimate_1': 'Lenient Sentence',
  'NameIgna_Ultimate_2': 'Aggravated Sentence',
  'NameIgna_Ultimate_3': 'Sin Upon Sin',
  'NameIgna_Ultimate_4': 'No Escape',
  'NameIgna_Ultimate_5': 'Final Judgment',
  'NameJoshua_Attack_1': 'Glass Marble',
  'NameJoshua_Attack_2': 'Water Bomb',
  'NameJoshua_Ultimate': 'Ascend to Heaven, Quickly',
  'NameJoshua_Ultimate_1': 'Forget It? Rewrite It',
  'NameJoshua_Ultimate_2': 'Danger Is Fine',
  'NameJoshua_Ultimate_3': 'Cross Them All Out',
  'NameJoshua_Ultimate_4': "Don't Stop Me",
  'NameJoshua_Ultimate_5': 'Tear Out This Page',
  'NameKPW-3_Attack_1': 'Heavy Punch',
  'NameKPW-3_Attack_2': 'Defensive Stance',
  'NameKPW-3_Ultimate': 'Concentrated Fire!',
  'NameKPW-3_Ultimate_1': 'Red Alert',
  'NameKPW-3_Ultimate_2': 'Sustained Alarm',
  'NameKPW-3_Ultimate_3': 'Maximum Readiness',
  'NameKPW-3_Ultimate_4': 'Ship-Wide Broadcast',
  'NameKPW-3_Ultimate_5': 'Hold the Post',
  'NameLaimont_Attack_1': 'Annotation',
  'NameLaimont_Attack_2': 'A Lemon Slice',
  'NameLaimont_Ultimate': 'Correction',
  'NameLaimont_Ultimate_1': 'Proofread',
  'NameLaimont_Ultimate_2': 'Confiscation',
  'NameLaimont_Ultimate_3': 'Revision',
  'NameLaimont_Ultimate_4': 'Clean Proof',
  'NameLaimont_Ultimate_5': 'Final Draft',
  'NameLiufeng_Attack_1': 'Twin Fists',
  'NameLiufeng_Attack_2': 'Dragon Leap',
  'NameLiufeng_Ultimate': 'Beacon Flames',
  'NameLiufeng_Ultimate_1': 'Burning',
  'NameLiufeng_Ultimate_2': 'Immolation',
  'NameLiufeng_Ultimate_3': 'Immolation: Blaze',
  'NameLiufeng_Ultimate_4': 'Last Line of Defense',
  'NameLiufeng_Ultimate_5': 'Undying War Flames',
  'NameMikololo_Attack_1': 'Sweep',
  'NameMikololo_Attack_2': 'Logistics Resupply',
  'NameMikololo_Ultimate': 'Guardian of the Timid',
  'NameMikololo_Ultimate_1': 'Bath Time',
  'NameMikololo_Ultimate_2': 'Grand Cleanup',
  'NameMikololo_Ultimate_3': 'Warehouse Inventory',
  'NameMikololo_Ultimate_4': 'Full Resupply',
  'NameMikololo_Ultimate_5': 'Protect Everyone',
  'NameOday_Attack_1': 'Second Hand',
  'NameOday_Attack_2': 'Advance the Hour Hand',
  'NameOday_Ultimate': 'Behold the Aurora!',
  'NameOday_Ultimate_1': 'Thirty Hours a Day',
  'NameOday_Ultimate_2': 'Ahead of Time',
  'NameOday_Ultimate_3': 'Aurora Never Sets',
  'NameOday_Ultimate_4': 'Echo of Time',
  'NameOday_Ultimate_5': 'Song of Eternal Day',
  'NameOpray_Attack_1': 'Call Out',
  'NameOpray_Attack_2': 'Tactical Comms',
  'NameOpray_Ultimate': 'Resonant Harmony',
  'NameOpray_Ultimate_1': 'High-Frequency Resonance',
  'NameOpray_Ultimate_2': 'Same-Frequency Link',
  'NameOpray_Ultimate_3': 'Full-Frequency Broadcast',
  'NameOpray_Ultimate_4': 'Chorus of Voices',
  'NameOpray_Ultimate_5': 'Resonance of Ten Thousand Sounds',
  'NamePiece_Attack_1': 'Kitty Punch',
  'NamePiece_Attack_2': 'Colorful Ball',
  'NamePiece_Ultimate': 'Meow!',
  'NamePiece_Ultimate_1': 'The Cardboard Box Is Mine',
  'NamePiece_Ultimate_2': 'Reinforced Cardboard Box',
  'NamePiece_Ultimate_3': 'Double-Layer Cardboard Box',
  'NamePiece_Ultimate_4': 'The King Sent Me to Patrol the Mountain',
  'NamePiece_Ultimate_5': 'Kitty Castle',
  'NameRTW-5_Attack_1': 'Scan Needle',
  'NameRTW-5_Attack_2': 'Body Scan',
  'NameRTW-5_Ultimate': 'Treatment in Progress!',
  'NameRTW-5_Ultimate_1': 'Healing Prelude',
  'NameRTW-5_Ultimate_2': 'Symphony',
  'NameRTW-5_Ultimate_3': 'Virtuoso Movement',
  'NameRTW-5_Ultimate_4': 'Extended Performance',
  'NameRTW-5_Ultimate_5': 'Encore Performance',
  'NameRicochet_Attack_1': 'Lesson',
  'NameRicochet_Attack_2': 'Bad Advice',
  'NameRicochet_Ultimate': 'Blazing Charge',
  'NameRicochet_Ultimate_1': 'Blazing Charge: Shadow',
  'NameRicochet_Ultimate_2': 'Blazing Charge: Blaze',
  'NameRicochet_Ultimate_3': 'Blazing Charge: Storm',
  'NameRicochet_Ultimate_4': 'Blazing Charge: Frenzy',
  'NameRicochet_Ultimate_5': 'Blazing Charge: Twin Wolves',
  'NameRydon_Attack_1': 'Wooden Staff',
  'NameRydon_Attack_2': 'Grapevine',
  'NameRydon_Ultimate': 'Blessing of Light',
  'NameRydon_Ultimate_1': 'Unforgettable',
  'NameRydon_Ultimate_2': 'Once Seen, Never Forgotten',
  'NameRydon_Ultimate_3': 'Vivid Before the Eyes',
  'NameRydon_Ultimate_4': 'A Little Harder',
  'NameRydon_Ultimate_5': 'Remembered Forever',
  'NameSacador_Attack_1': 'Light Bullet',
  'NameSacador_Attack_2': 'Clinical Prescription',
  'NameSacador_Ultimate': 'In My Name, I Bestow Light Upon Thee',
  'NameSacador_Ultimate_1': 'Ring of Orpheus',
  'NameSacador_Ultimate_2': "Serpent Staff's Protection",
  'NameSacador_Ultimate_3': 'Blood of Longevity',
  'NameSacador_Ultimate_4': 'Millennium Pharmacopeia',
  'NameSacador_Ultimate_5': 'Sleepless Research',
  'NameScorpion_Attack_1': 'Tail Sting',
  'NameScorpion_Attack_2': 'Poison Mist Veil',
  'NameScorpion_Ultimate': 'Rhapsody of Venom',
  'NameScorpion_Ultimate_1': 'Rhapsody of Venom: Spread',
  'NameScorpion_Ultimate_2': 'Rhapsody of Venom: Blaze',
  'NameScorpion_Ultimate_3': 'Rhapsody of Venom: Scatter',
  'NameScorpion_Ultimate_4': 'Rhapsody of Venom: Delusion',
  'NameScorpion_Ultimate_5': 'Overthrow and Rebuild',
  'NameServal_Attack_1': 'Swift Stab',
  'NameServal_Attack_2': 'Pounce Kill',
  'NameServal_Ultimate': 'Night Hunt',
  'NameServal_Ultimate_1': 'Leave No Survivors',
  'NameServal_Ultimate_1 ': 'Phantom Steps: Move',
  'NameServal_Ultimate_2': 'No Escape',
  'NameServal_Ultimate_3': 'Bite and Hold',
  'NameServal_Ultimate_4': 'Next Is You',
  'NameServal_Ultimate_5': 'Not a Shard Remains',
  'NameSeverin_Attack_1': 'Summoned',
  'NameSeverin_Attack_2': 'Scarlet Maze',
  'NameSeverin_Attack_2h': 'Scarlet Maze',
  'NameSeverin_Attack_2hh': 'Scarlet Maze',
  'NameSeverin_Ultimate': 'Devour All Things',
  'NameSeverin_Ultimate_1': 'Reversing Sands: Eternal',
  'NameSeverin_Ultimate_2': 'Reversing Sands: Ashes',
  'NameSeverin_Ultimate_3': 'Reversing Sands: Burning',
  'NameSeverin_Ultimate_4': 'Reversing Sands: Devouring',
  'NameSeverin_Ultimate_5': 'House Head',
  'NameZero_Attack_1': 'Resonance',
  'NameZero_Attack_2': 'Authority in Unison',
  'NameZero_Ultimate': 'Pure Devoted Heart',
  'NameZero_Ultimate_1': 'Pure Devoted Heart: Crimson',
  'NameZero_Ultimate_2': 'Pure Devoted Heart: Hatred',
  'NameZero_Ultimate_3': 'Pure Devoted Heart: Source',
  'NameZero_Ultimate_4': 'Pure Devoted Heart: Annihilation',
  'NameZero_Ultimate_5': '……Annihilation',
};

async function api(pathname, { method = 'GET', body } = {}, attempt = 0) {
  let r;
  try {
    r = await fetch(BASE + pathname, {
      method,
      headers: { authorization: 'Bearer ' + TOKEN, accept: 'application/json', 'content-type': 'application/json', 'user-agent': 'ZeroERA-SkillName-Fix' },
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

function validate(source, target) {
  const issues = [];
  const ph = /\{[^}]+}|<[^>]+>/g;
  const sp = [...source.matchAll(ph)].map(x => x[0]).sort();
  const tp = [...target.matchAll(ph)].map(x => x[0]).sort();
  if (JSON.stringify(sp) !== JSON.stringify(tp)) issues.push('PLACEHOLDER_MISMATCH');
  if (!target.trim()) issues.push('EMPTY');
  if (/[\u3400-\u9fff]/.test(target)) issues.push('HAN_IN_TARGET');
  return issues;
}

const matrix = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/localization/coverage-matrix.json'), 'utf8'));
const stringIdByKey = new Map();
for (const row of matrix.matrix) {
  if (row.targetLocale === 'en' && row.sourceKey) stringIdByKey.set(row.sourceKey, row.phraseId);
}

const results = [];
let done = 0;
for (const [key, neu] of Object.entries(EN_SKILL_NAMES)) {
  const sid = stringIdByKey.get(key);
  const rec = { key, stringId: sid ?? null, to: neu, status: 'pending' };
  try {
    if (!sid) { rec.status = 'no-string-id'; results.push(rec); continue; }
    const srcResp = await api('/strings/' + sid);
    const srcText = (srcResp.data ?? srcResp).text;
    const issues = validate(String(srcText || ''), neu);
    if (issues.length) { rec.status = 'invalid:' + issues.join(','); results.push(rec); continue; }
    const list = await api('/translations?stringId=' + sid + '&languageId=en');
    const items = (list.data ?? []).map(x => x.data ?? x);
    let tid = items.find(x => x.text === neu)?.id;
    let created = false;
    if (!tid) {
      if (items.length) {
        // PATCH the first existing translation (preserve id)
        tid = items[0].id;
        await api('/translations', { method: 'PATCH', body: [{ op: 'replace', path: '/' + tid, value: { text: neu } }] });
      } else {
        const c = await api('/translations', { method: 'POST', body: { stringId: Number(sid), languageId: 'en', text: neu, addToTm: false } });
        tid = (c.data ?? c).id;
        created = true;
      }
    }
    const got = await api('/translations/' + tid);
    const gt = got.data ?? got;
    if (gt.text !== neu) { rec.status = 'readback-mismatch'; results.push(rec); continue; }
    const appr = await api('/approvals?translationId=' + tid);
    const approvals = (appr.data ?? []).map(x => x.data ?? x);
    const active = approvals.find(a => !['disapproved', 'rejected'].includes(String(a.approvalStatus ?? '').toLowerCase()));
    let aid = active?.id;
    if (!aid) {
      const c = await api('/approvals', { method: 'POST', body: { translationId: Number(tid) } });
      aid = (c.data ?? c).id;
    }
    rec.translationId = tid;
    rec.approvalId = aid;
    rec.created = created;
    rec.status = 'ok';
  } catch (e) {
    rec.status = 'error: ' + e.message.slice(0, 120);
  }
  done++;
  if (done % 30 === 0) console.log(`progress ${done}/${Object.keys(EN_SKILL_NAMES).length}`);
  results.push(rec);
}
fs.writeFileSync(path.join(ROOT, 'data/localization/en-skill-names-report.json'), JSON.stringify(results, null, 2));
console.log('ok:', results.filter(r => r.status === 'ok').length, '/', results.length);
for (const r of results.filter(r => r.status !== 'ok')) console.log('FAIL', r.key, r.status);
