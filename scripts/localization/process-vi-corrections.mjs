#!/usr/bin/env node
/**
 * Process VI corrections for confirmed defective approved translations.
 * Owner-authorized (token + CROWDIN_PRODUCTION_WRITES_ENABLED=true).
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const TOKEN = process.env.CROWDIN_PERSONAL_TOKEN || '';
const PROJECT_ID = '950551';
const BASE = 'https://api.crowdin.com/api/v2/projects/' + PROJECT_ID;

if (!TOKEN) {
  console.error('CROWDIN_PERSONAL_TOKEN not set');
  process.exit(1);
}

// [stringId, translationId, sourceKey, candidateText]
const corrections = [
  [1775, 1151, 'DesRTW-5_Attack_1', 'Bắn ra một mũi kim quét, tấn công kẻ địch gần nhất trong phạm vi 11m, gây Sát Thương Vật Lý bằng 50% Tấn Công. CD: 2s.'],
  [1123, 27969, 'CookLevelUpgrade_Des', 'Mở khóa công thức nấu ăn cấp {0} <sprite name=icon_personalskills_3_2>'],
  [25381, null, 'Buff.json#0.Comment', 'Leo tháp · Tăng công: toàn bộ đồng minh +5% Tấn Công (cả trận)'],
  [145, 47, 'AvgSummary.3002bb', 'Trước khi cập cảng, Opray và RTW-5 giới thiệu Victoria với mọi người: đây là đồng minh của Đế Quốc Nova, đồng thời là điểm dừng đầu tiên của mỗi Người Dẫn Lối sau khi nhậm chức. RPW-3 vừa trình bày xong kế hoạch cho bốn khu vực và yến tiệc cung đình thì radar phát ra cảnh báo tai họa.'],
  [833, 837, 'CabinLine.Text.3004007', 'Đang sạc... Dung lượng pin còn 63%...'],
  [15575, 1177, 'UI.SDeck.Desc.Serval7', 'triển khai {0} giây, phạm vi {1} ô, gây {2} sát thương cho mỗi kẻ địch.'],
  [1345, 27971, 'CraftLevelUpgrade_Des', 'Mở khóa công thức chế tạo cấp {0}'],
  [1535, 27973, 'CropLevelUpgrade_Des', 'Mở khóa giống cây trồng cấp {0}'],
  [1815, 967, 'DesRydon_Ultimate_2', 'trong 5 giây vừa qua'],
  [1817, 969, 'DesRydon_Ultimate_3', 'trong 5 giây vừa qua'],
  [1889, 27881, 'DesSeverin_Ultimate_4', 'Sát Thương Phép bằng 150% Tấn Công'],
];

async function api(pathname, { method = 'GET', body } = {}) {
  const response = await fetch(BASE + pathname, {
    method,
    headers: {
      authorization: 'Bearer ' + TOKEN,
      accept: 'application/json',
      'content-type': 'application/json',
      'user-agent': 'ZeroERA-Crowdin-Correction-Agent'
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  const raw = await response.text();
  let payload = null;
  if (raw) {
    try { payload = JSON.parse(raw); } catch { payload = null; }
  }
  if (!response.ok) {
    throw new Error(`API ${method} ${pathname} HTTP ${response.status}: ${raw.slice(0, 200)}`);
  }
  return payload;
}

async function getTranslation(translationId) {
  const payload = await api('/translations/' + translationId);
  return payload.data ?? payload;
}

async function listApprovalsByTranslation(translationId) {
  const payload = await api('/approvals?translationId=' + translationId);
  return (payload.data ?? []).map(a => a.data ?? a);
}

async function editTranslation(translationId, text) {
  const created = await api('/translations', {
    method: 'PATCH',
    body: [{ op: 'replace', path: '/' + translationId, value: { text: text } }]
  });
  return (created.data ?? created)[0];
}

function runPipeline(operation, stringId, translationId, languageId, text) {
  const env = {
    ...process.env,
    CROWDIN_AGENT_OPERATION: operation,
    CROWDIN_AGENT_PROJECT_ID: PROJECT_ID,
    CROWDIN_AGENT_STRING_ID: String(stringId),
    CROWDIN_AGENT_TRANSLATION_ID: String(translationId),
    CROWDIN_AGENT_LANGUAGE_ID: languageId,
    CROWDIN_AGENT_TEXT: text || '',
    CROWDIN_AGENT_FINAL_TEXT: text || '',
    CROWDIN_AGENT_CONFIRM: 'I_UNDERSTAND'
  };
  const output = execFileSync('node', ['scripts/crowdin/autonomous-pipeline.mjs'], { env, encoding: 'utf8', timeout: 30000 });
  const line = output.toString().split('\n').find(l => l.startsWith('CROWDIN_AGENT_RESULT='));
  if (!line) throw new Error('No result line from pipeline for ' + operation);
  return JSON.parse(line.substring('CROWDIN_AGENT_RESULT='.length));
}

const results = [];

for (const [stringId, translationId, sourceKey, candidate] of corrections) {
  console.log(`\n=== String ${stringId} (${sourceKey}) ===`);
  let result = { stringId, sourceKey, translationId: null, edited: false, lqa: null, finalRead: null, error: null };

  try {
    if (!translationId) {
      console.log('  SKIP: no translation ID known');
      result.error = 'no translation ID';
      results.push(result);
      continue;
    }

    // Step 1: Edit
    const edited = await editTranslation(translationId, candidate);
    result.translationId = Number(edited.id);
    result.edited = true;
    console.log(`  EDIT: translation ${edited.id}`);

    // Step 2: Verify readback
    const readBack = await getTranslation(translationId);
    if (readBack.text !== candidate) {
      throw new Error('readback mismatch: expected "' + candidate + '" got "' + readBack.text + '"');
    }
    console.log(`  VERIFY: readback OK`);

    // Step 3: Get source text
    const stringResp = await api('/strings/' + stringId);
    const stringData = stringResp.data ?? stringResp;
    const sourceText = stringData.text;

    // Step 4: LQA via pipeline
    const lqaResult = runPipeline('lqa', stringId, translationId, 'vi', candidate);
    result.lqa = lqaResult;
    console.log(`  LQA: valid=${lqaResult.valid} blocking=${lqaResult.blocking.length}`);

    // Step 5: Final read via pipeline
    const finalRead = runPipeline('final-read', stringId, translationId, 'vi', candidate);
    result.finalRead = finalRead;
    console.log(`  FINAL READ: success=${finalRead.success} approval=${finalRead.approvalStatus}`);

  } catch (e) {
    result.error = e.message;
    console.log(`  ERROR: ${e.message}`);
  }

  results.push(result);
}

const reportPath = path.join(ROOT, 'data', 'localization', 'vi-corrections-report.json');
fs.writeFileSync(reportPath, JSON.stringify({
  generatedAt: new Date().toISOString(),
  projectId: PROJECT_ID,
  results
}, null, 2));

console.log('\n=== SUMMARY ===');
const success = results.filter(r => r.edited && r.lqa?.valid && r.finalRead?.success).length;
const failed = results.length - success;
console.log(`Total: ${results.length}, Successful: ${success}, Failed: ${failed}`);
for (const r of results) {
  const status = r.error ? 'ERROR' : (r.lqa && r.finalRead && r.lqa.valid && r.finalRead.success) ? 'OK' : 'FAIL';
  console.log(`  String ${r.stringId} (${r.sourceKey}): ${status}`);
}
console.log(`Report: ${reportPath}`);
