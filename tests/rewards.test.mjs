import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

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
  for (const enemy of read('enemies.json')) {
    assert.ok(enemy.levels.length, `${enemy.id} has levels`);
    assert.deepEqual(enemy.levels.map((row) => row.level), enemy.levels.map((_, index) => index + 1), `${enemy.id} levels`);
  }
});
