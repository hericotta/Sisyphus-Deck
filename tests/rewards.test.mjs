import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { register } from 'node:module';

register('./ts-extension-hook.mjs', import.meta.url);
const { splitPools } = await import('../src/lib/rewards.ts');

const read = (name) => JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'normalized', name), 'utf8'));

test('every reward and ingredient is a named item', () => {
  const rows = [
    ...read('stages.json').flatMap((stage) => [...stage.rewards.first, ...stage.rewards.repeat]),
    ...read('enemies.json').flatMap((enemy) => enemy.drops),
    ...read('recipes.json').flatMap((recipe) => [...recipe.costs, ...recipe.rewards])
  ];
  assert.ok(rows.length > 300);
  assert.deepEqual(rows.filter((row) => !row.name?.zh || row.id == null), []);
});

test('rewards follow their type, not items that share the ID', () => {
  // Type 6 with ID 3 is cooking EXP; ID 3 is also the Electrolyte (UnionGoods).
  const cooking = read('recipes.json').filter((recipe) => recipe.group.key === 'cooking');
  assert.equal(cooking.length, 22);
  for (const recipe of cooking) assert.deepEqual(recipe.rewards.map((reward) => reward.name.key), ['ExpDes.1003'], recipe.slug);
});

test('synthesis and dismantling mirror each other', () => {
  const byGroup = (key) => read('recipes.json').filter((recipe) => recipe.group.key === key);
  const flow = (from, to) => `${from[0].id}>${to[0].id}`;
  const made = byGroup('synthesis').map((recipe) => flow(recipe.costs, recipe.rewards)).sort();
  const undone = byGroup('dismantle').map((recipe) => flow(recipe.rewards, recipe.costs)).sort();
  assert.equal(made.length, 15);
  assert.deepEqual(undone, made);
});

test('enemies list one stat row per level', () => {
  // No table gives the levels of the enemies that only the text map names.
  for (const enemy of read('enemies.json').filter((row) => row.raw)) {
    assert.ok(enemy.levels.length, `${enemy.id} has levels`);
    assert.deepEqual(enemy.levels.map((row) => row.level), enemy.levels.map((_, index) => index + 1), `${enemy.id} levels`);
  }
});

test('rewards on one shared chance fold into pools without losing any', () => {
  const stages = read('stages.json');
  let folded = 0;
  for (const rewards of stages.flatMap((stage) => [stage.rewards.first, stage.rewards.repeat])) {
    const { single, pools } = splitPools(rewards);
    assert.equal(single.length + pools.flat().length, rewards.length);
    assert.deepEqual(new Set([...single, ...pools.flat()]), new Set(rewards));
    for (const pool of pools) {
      folded += 1;
      assert.ok(pool.length >= 8);
      assert.equal(new Set(pool.map((reward) => `${reward.chance}|${reward.num}|${reward.max}`)).size, 1);
    }
  }
  assert.ok(folded > 10, `${folded} pools`);
  // A certain reward is always shown by itself, however many there are.
  assert.equal(splitPools(Array.from({ length: 20 }, (_, id) => ({ id, num: 1 }))).pools.length, 0);
});
