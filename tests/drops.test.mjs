import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { table } from './support/tables.mjs';

const json = (...parts) => JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', ...parts), 'utf8'));
const read = (name) => json('normalized', name);

const stages = read('stages.json');
const enemies = read('enemies.json');
const dungeons = read('systems.json').resDungeons;
const stageRows = new Map(table('Stage').map((row) => [row.ID, row]));

// The tables once more, read on their own: pack → the pools it names that exist.
const pools = new Map(table('DropPool').map((row) => [row.ID, row]));
const packs = new Map(table('Drop').map((row) => [row.ID, (row.DropPoolIds ?? []).map((id) => pools.get(id)).filter(Boolean)]));

/** Item → how likely each total amount of one run is, worked out pool by pool. */
function outcomes(pack) {
  const items = new Map();
  for (const pool of packs.get(pack) ?? []) {
    const weights = pool.RewardPools.map((reward) => (pool.RewardPools.length > 1 ? reward.Weight : 1));
    const all = weights.reduce((sum, weight) => sum + weight, 0);
    for (const id of new Set(pool.RewardPools.map((reward) => reward.ID))) {
      const before = items.get(id) ?? new Map([[0, 1]]);
      const after = new Map();
      const put = (amount, chance) => chance > 1e-12 && after.set(amount, (after.get(amount) ?? 0) + chance);
      for (const [amount, chance] of before) {
        let none = 1;
        pool.RewardPools.forEach((reward, index) => {
          if (reward.ID !== id) return;
          const share = (pool.DropRate / 1000) * (weights[index] / all);
          none -= share;
          put(amount + reward.Num, chance * share);
        });
        put(amount, chance * none);
      }
      items.set(id, after);
    }
  }
  return items;
}

test('a stage names every item of its two packs once, with the least and most a run gives and how often it comes up', () => {
  for (const stage of stages) {
    const row = stageRows.get(stage.id);
    for (const [when, pack] of [['first', row.DropID], ['repeat', row.RepeatDropID]]) {
      const expected = outcomes(pack);
      assert.deepEqual(stage.rewards[when].map((reward) => reward.id), [...expected.keys()], `${stage.id} ${when}`);
      for (const reward of stage.rewards[when]) {
        const amounts = expected.get(reward.id);
        const given = [...amounts.keys()].filter(Boolean);
        assert.deepEqual([reward.num, reward.max ?? reward.num], [Math.min(...given), Math.max(...given)], `${stage.id} ${when}: item ${reward.id}`);
        assert.ok(Math.abs((reward.chance ?? 1) - (1 - (amounts.get(0) ?? 0))) < 1e-9, `${stage.id} ${when}: item ${reward.id}`);
        assert.ok(reward.name?.vi && reward.name.en && reward.path, `${stage.id}: reward ${reward.id}`);
      }
    }
  }
  // Story and battle stages and dungeon floors; the Abyss pays through its progress boxes.
  assert.equal(stages.filter((stage) => stage.rewards.first.length).length, 88);
  assert.equal(stages.filter((stage) => stage.rewards.repeat.length).length, 27);
});

test('the enemies of field battles are the only ones that drop something', () => {
  const levels = Map.groupBy(table('MonsterLevel'), (row) => row.MonsterID);
  let droppers = 0;
  for (const enemy of enemies) {
    const rows = levels.get(enemy.id) ?? [];
    const rewards = rows.flatMap((row) => (packs.get(row.DropGoods1) ?? []).flatMap((pool) => pool.RewardPools));
    assert.equal(enemy.drops.length > 0, rewards.length > 0, `enemy ${enemy.id}`);
    if (!rewards.length) continue;
    droppers += 1;
    assert.equal(enemy.mode, 'idle', `enemy ${enemy.id}`);
    const [cree, ...goods] = enemy.drops;
    assert.deepEqual([cree.path, cree.num], ['/items/5', rows[0].DropCoin]);
    assert.equal(new Set(rows.map((row) => row.DropCoin)).size, 1, `enemy ${enemy.id}: Cree changes with the level`);
    assert.deepEqual(new Set(goods.map((item) => item.id)), new Set(rewards.map((reward) => reward.ID)));
    for (const { id, num, max = num } of goods) {
      const amounts = rewards.filter((reward) => reward.ID === id).map((reward) => reward.Num);
      assert.deepEqual([num, max], [Math.min(...amounts), Math.max(...amounts)], `enemy ${enemy.id}, item ${id}`);
    }
  }
  assert.equal(droppers, 13);
});

test('what the pages say once for a whole dungeon holds for each of its floors', () => {
  const byId = new Map(stages.map((stage) => [stage.id, stage]));
  for (const dungeon of dungeons) {
    const floors = dungeon.stages.map((floor) => byId.get(floor.id));
    assert.equal(new Set(floors.map((floor) => `${floor.cost.num}|${floor.limitTime}`)).size, 1, `dungeon ${dungeon.id}`);
    // The range on /drops covers the amount on every floor that gives the item, and misses no item.
    for (const when of ['first', 'repeat']) {
      const given = Map.groupBy(floors.flatMap((floor) => floor.rewards[when]), (reward) => reward.id);
      assert.deepEqual(new Set(dungeon.rewards[when].map((reward) => reward.id)), new Set(given.keys()), `dungeon ${dungeon.id} ${when}`);
      for (const reward of dungeon.rewards[when]) {
        const amounts = given.get(reward.id);
        assert.deepEqual(
          [reward.num, reward.max ?? reward.num],
          [Math.min(...amounts.map((entry) => entry.num)), Math.max(...amounts.map((entry) => entry.max ?? entry.num))],
          `dungeon ${dungeon.id} ${when}: item ${reward.id}`
        );
      }
    }
    for (const floor of dungeon.stages) assert.deepEqual(floor.rewards, byId.get(floor.id).rewards, `floor ${floor.id}`);
    // What the planner counts with: the average over every outcome of a run.
    for (const floor of dungeon.stages) {
      const expected = outcomes(stageRows.get(floor.id).RepeatDropID);
      const averages = [...expected.values()].map((amounts) => [...amounts].reduce((sum, [amount, chance]) => sum + amount * chance, 0));
      const given = Object.values(floor.averages);
      assert.equal(given.length, averages.length, `floor ${floor.id}`);
      averages.forEach((average, index) => assert.ok(Math.abs(average - given[index]) < 1e-6 * average, `floor ${floor.id}: ${given[index]} instead of ${average}`));
    }
  }
});

test('a stage names its cost and coins after the items they are', () => {
  for (const stage of stages) {
    const row = stageRows.get(stage.id);
    assert.deepEqual([stage.cost?.num ?? 0, stage.cree?.num ?? 0], [row.ConsumeAmount, row.DropCoin], `stage ${stage.id}`);
    if (stage.cost) assert.equal(stage.cost.path, '/items/8');
    if (stage.cree) assert.equal(stage.cree.path, '/items/5');
  }
});

test('the page of every former drop pack leads to who gives it', () => {
  const redirects = read('redirects.json');
  const givers = new Map([...packs.keys()].map((id) => [id, new Set()]));
  for (const row of stageRows.values()) for (const id of [row.DropID, row.RepeatDropID]) givers.get(id)?.add(`/stages/${row.ID}`);
  for (const row of table('MonsterLevel')) givers.get(row.DropGoods1)?.add(`/enemies/${row.MonsterID}`);
  const pages = new Set([...stages, ...enemies].map((row) => row.path));
  let direct = 0;
  for (const [id, from] of givers) {
    const target = redirects[`/drops/${id}`];
    if (from.size === 1) {
      assert.ok(from.has(target) && pages.has(target), `pack ${id} leads to ${target}`);
      direct += 1;
    } else assert.equal(target, '/drops', `pack ${id}`);
  }
  assert.ok(direct > 100, `${direct} packs`);
});
