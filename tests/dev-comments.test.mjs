import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { translateDevComment } from '../scripts/localization/dev-comments.mjs';

const ctx = {
  heroNameByZh: (zh) => ({ 瑞冬: { vi: 'Rydon', en: 'Rydon' } })[zh] ?? null,
  itemNameById: (id) => ({ 220004: { vi: 'A', en: 'A' }, 220001: { vi: 'B', en: 'B' } })[id] ?? null,
  itemNameByZh: () => null
};

test('designer comments are translated by pattern; bookkeeping notes are dropped', () => {
  assert.deepEqual(translateDevComment('掉落包2', ctx), { vi: 'Gói rơi 2', en: 'Drop Pack 2' });
  assert.deepEqual(translateDevComment('瑞冬特殊掉落包', ctx), { vi: 'Gói rơi đặc biệt: Rydon', en: 'Rydon Special Drop Pack' });
  assert.equal(
    translateDevComment('主线0-2首通-抽卡券（经济表系统产出 r56）', ctx).en,
    'Main Story 0-2 · First Clear · Recruitment Ticket'
  );
  assert.equal(translateDevComment('资源本200403每次掉落1(占位)', ctx).vi, 'Phó bản tài nguyên 200403 · Rơi mỗi lượt 1 (tạm)');
  assert.equal(
    translateDevComment('关卡2掉落池1（11-24 已无关卡引用，保留）', ctx).en,
    'Stage 2 · Drop Pool 1 (no longer used by any stage, kept)'
  );
  assert.equal(translateDevComment('合成 坚壁高级证章 220004 = 3 × 低级 220001', ctx).en, 'Combine A = 3 × B');
});

test('an unknown comment or note is left untranslated rather than guessed', () => {
  assert.equal(translateDevComment('完全未知的备注', ctx), null);
  assert.equal(translateDevComment('掉落包1（一条没有规则的备注）', ctx), null);
  assert.equal(translateDevComment('', ctx), null);
});

const normalized = path.join(process.cwd(), 'data', 'normalized');
const haveData = fs.existsSync(path.join(normalized, 'drops.json'));
const read = (file) => JSON.parse(fs.readFileSync(path.join(normalized, file), 'utf8'));
const CJK = /[㐀-鿿]/;

test('every Chinese label shown on drop, recipe, item and stage pages has vi and en', { skip: !haveData }, () => {
  const missing = [];
  const check = (value, where) => {
    if (value?.zh && CJK.test(value.zh) && !(value.vi && value.en)) missing.push(`${where}: ${value.zh}`);
  };
  for (const drop of read('drops.json')) {
    check(drop.label, `drop ${drop.id}`);
    for (const pool of drop.pools) {
      check(pool.label, `pool ${pool.id}`);
      for (const reward of pool.rewards) for (const c of reward.candidates) check(c.name, `drop ${drop.id} reward`);
    }
  }
  for (const recipe of read('recipes.json')) {
    check(recipe.name, `recipe ${recipe.id}`);
    if (recipe.kind === 'compose') check(recipe.description, `compose ${recipe.id}`);
  }
  for (const item of read('source-items.json')) check(item.names, `source item ${item.key}`);
  for (const stage of read('stages.json')) {
    check(stage.stageIndexLabel, `stage ${stage.id}`);
    check(stage.commentLabel, `stage ${stage.id}`);
  }
  assert.deepEqual(missing, []);
});

test('story text that ships as literal Chinese is translated', { skip: !haveData }, () => {
  const missing = new Set();
  const walk = (value) => {
    if (!value || typeof value !== 'object') return;
    if ('zh' in value && ('vi' in value || 'translations' in value)) {
      const vi = value.vi ?? value.translations?.vi;
      if (value.zh && CJK.test(value.zh) && (!vi || CJK.test(vi))) missing.add(value.zh);
      return;
    }
    for (const [key, child] of Object.entries(value)) if (key !== 'raw') walk(child);
  };
  for (const entry of read('story.json')) walk(entry);
  assert.deepEqual([...missing], []);
});
