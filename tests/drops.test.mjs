import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const json = (...parts) => JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', ...parts), 'utf8'));
const read = (name) => json('normalized', name);
const table = (name) => json('source', 'game-tables', 'ScarletTide-ZeroEra-GameTables', `${name}.json`);

const stages = read('stages.json');
const enemies = read('enemies.json');
const dungeons = read('systems.json').resDungeons;
const stageRows = new Map(table('Stage').map((row) => [row.ID, row]));

// The tables once more, read on their own: pack → the pools it names that exist.
const pools = new Map(table('DropPool').map((row) => [row.ID, row]));
const packs = new Map(table('Drop').map((row) => [row.ID, (row.DropPoolIds ?? []).map((id) => pools.get(id)).filter(Boolean)]));

test('a stage gives what its two packs hold, and the chances of a pool add up to how often it comes up', () => {
  for (const stage of stages) {
    const row = stageRows.get(stage.id);
    for (const [when, pack] of [['first', row.DropID], ['repeat', row.RepeatDropID]]) {
      const given = [...stage.rewards[when]];
      for (const pool of packs.get(pack) ?? []) {
        const part = given.splice(0, pool.RewardPools.length);
        assert.deepEqual(part.map(({ id, num }) => [id, num]), pool.RewardPools.map(({ ID, Num }) => [ID, Num]), `${stage.id} ${when}`);
        const chance = part.reduce((sum, reward) => sum + (reward.chance ?? 1), 0);
        assert.ok(Math.abs(chance - pool.DropRate / 1000) < 1e-9, `${stage.id} ${when}: ${chance}`);
        for (const reward of part) assert.ok(reward.name?.vi && reward.name.en && reward.path, `${stage.id}: reward ${reward.id}`);
      }
      assert.deepEqual(given, [], `${stage.id} ${when} gives more than its pack`);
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
  const firstClears = new Set();
  for (const dungeon of dungeons) {
    const floors = dungeon.stages.map((floor) => byId.get(floor.id));
    assert.equal(new Set(floors.map((floor) => `${floor.cost.num}|${floor.limitTime}`)).size, 1, `dungeon ${dungeon.id}`);
    for (const floor of floors) firstClears.add(JSON.stringify(floor.rewards.first));
    // The range on /drops covers the amount on every floor.
    for (const reward of dungeon.rewards.repeat) {
      const amounts = floors.map((floor) => floor.rewards.repeat.find((entry) => entry.path === reward.path).num);
      assert.deepEqual([reward.num, reward.max ?? reward.num], [Math.min(...amounts), Math.max(...amounts)], `dungeon ${dungeon.id}`);
    }
  }
  assert.equal(firstClears.size, 1, 'the first clear pays the same on every floor of every dungeon');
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
