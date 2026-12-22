import assert from 'node:assert/strict';
import { register } from 'node:module';
import test from 'node:test';

register('./ts-extension-hook.mjs', import.meta.url);
const { balance, cleanPlan, farmRuns, fullPlan, planCost, spend } = await import('../src/lib/planner.ts');
const { parseFloors, parseOwned, parsePlans } = await import('../src/lib/planner-store.ts');
const { getCharacters, getSystems, getTidemarks } = await import('../src/lib/server/data.ts');

const EXP = [['big', 1000], ['mid', 100], ['small', 10]];
const cost = (sum, exp = 0, expItems = EXP) => ({ sum: new Map(Object.entries(sum)), exp, breaks: 0, expItems });
const plain = ({ items, exp }) => ({ items: Object.fromEntries(items), exp: exp.map(({ id, exp, stock, missing }) => ({ id, exp, stock, missing: Object.fromEntries(missing) })) });

test('needs add up and what is in stock is taken off', () => {
  const found = balance([cost({ cree: 500, ore: 3 }), cost({ cree: 250 })], new Map([['cree', 600], ['ore', 9]]));
  assert.deepEqual(plain(found), { items: { cree: { need: 750, missing: 150 }, ore: { need: 3, missing: 0 } }, exp: [] });
});

test('EXP items stand in for each other, and each set has its own pool', () => {
  const other = [['seed', 50]];
  const found = plain(balance([cost({}, 1500), cost({}, 700), cost({}, 120, other)], new Map([['small', 100], ['mid', 3]])));
  assert.deepEqual(found.exp, [
    { id: 'big,mid,small', exp: 2200, stock: 1300, missing: { mid: 9 } },
    { id: 'seed', exp: 120, stock: 0, missing: { seed: 3 } }
  ]);
  assert.deepEqual(plain(balance([cost({}, 1500)], new Map([['big', 2]]))).exp[0].missing, {}, 'more than enough');
});

test('carrying out a plan uses up its materials and never goes below zero', () => {
  const left = spend(cost({ cree: 500, ore: 3 }, 1234), new Map([['cree', 800], ['ore', 1], ['big', 1], ['mid', 5], ['small', 2], ['other', 4]]));
  // 1000 + 2×100 + 2×10 leaves 14, which one more mid pays for.
  assert.deepEqual(Object.fromEntries(left), { cree: 300, mid: 2, other: 4 });
  assert.deepEqual(Object.fromEntries(spend(cost({}, 40), new Map([['big', 1]]))), {}, 'a large item pays when there is no small one');
});

test('for every character and Tidemark, the stock a full plan needs is exactly enough', () => {
  const entries = [...getCharacters(), ...getTidemarks()].filter((entry) => entry.upgrade?.levels?.length);
  assert.ok(entries.length > 40);
  for (const { upgrade, id } of entries) {
    const own = planCost(upgrade, fullPlan(upgrade));
    const bare = balance([own], new Map());
    const stock = new Map([...[...bare.items].map(([key, { need }]) => [key, need]), ...bare.exp.flatMap((pool) => [...pool.missing])]);
    const covered = balance([own], stock);
    assert.ok([...covered.items.values()].every(({ missing }) => missing === 0), `${id} items`);
    assert.ok(covered.exp.every(({ missing }) => missing.size === 0), `${id} EXP`);
    assert.equal(spend(own, stock).size, 0, `${id} leaves nothing`);
  }
});

test('a stored plan is kept within the tables', () => {
  const upgrade = { maxLevel: 80, skills: [{ slot: 1, max: 6 }, { slot: 2, max: 6 }], major: [1, 2], minor: [1, 2, 3], levels: [], breaks: [] };
  assert.deepEqual(cleanPlan(upgrade, {}), fullPlan(upgrade));
  assert.deepEqual(cleanPlan(upgrade, { levelFrom: 90, levelTo: 20, skillFrom: [4], skillTo: [2, 'x'], majorFrom: -1, majorTo: 1, minorFrom: 2, minorTo: 1 }), {
    levelFrom: 80,
    levelTo: 80,
    skillFrom: [4, 1],
    skillTo: [4, 6],
    majorFrom: 0,
    majorTo: 1,
    minorFrom: 2,
    minorTo: 2
  });
});

test('damaged storage is dropped piece by piece', () => {
  assert.deepEqual(parsePlans('x'), []);
  assert.deepEqual(parsePlans([{ id: 5001, plan: { levelTo: 9 } }, { key: 'hero:5001', plan: null }, { key: 'x' }, null]), [{ key: 'hero:5001', plan: {} }]);
  assert.deepEqual(parseOwned([1]), new Map());
  assert.deepEqual(parseOwned({ cree: 1e12, 5: 0, 300003: 7, __proto__x: 4 }), new Map([['300003', 7], ['cree', 999_999_999]]));
});

const floor = (index, yields, cost = 30) => ({ index, cost, yields });
const need = (id, amount, items = [[id, 1]]) => ({ id, amount, items });

test('runs are counted on the floor that gives the most, and what else drops there counts, too', () => {
  const floors = [floor('01', { low: 5 }), floor('02', { low: 3, high: 1 }), floor('03', { high: 2, gold: 100 })];
  assert.deepEqual(farmRuns(floors, [need('low', 11), need('high', 7)]), { runs: [{ index: '01', runs: 3 }, { index: '03', runs: 4 }], total: 7, cost: 210, unreachable: [] });
  // The four runs for "high" already bring 400 gold.
  assert.equal(farmRuns(floors, [need('high', 7), need('gold', 400)]).total, 4);
  assert.equal(farmRuns(floors, [need('high', 7), need('gold', 401)]).total, 5);
  assert.deepEqual(farmRuns(floors.slice(0, 1), [need('low', 1), need('high', 7)]), { runs: [{ index: '01', runs: 1 }], total: 1, cost: 30, unreachable: ['high'] });
  assert.deepEqual(farmRuns(floors, [need('low', 0)]), { runs: [], total: 0, cost: 0, unreachable: [] });
  assert.equal(farmRuns([floor('01', { cree: 120_000 })], [need('cree', 1)]).total, 1, 'a little is still one run');
  // Side drops of floor 02 save runs on floor 01 only when floor 02 is counted first.
  assert.equal(farmRuns([floor('01', { low: 5 }), floor('02', { low: 4, high: 1 })], [need('low', 20), need('high', 5)]).total, 5);
});

test('an EXP pool is one need, whichever of its items drop', () => {
  const pool = need('exp', 5000, EXP);
  assert.equal(farmRuns([floor('01', { small: 20, mid: 3 }), floor('02', { big: 1, mid: 2 })], [pool]).total, Math.ceil(5000 / 1200));
});

test('the runs for everything maxed cover each material on average, and one run fewer does not', () => {
  const upgrades = [...getCharacters(), ...getTidemarks()].filter((entry) => entry.upgrade?.levels?.length).map((entry) => entry.upgrade);
  const keyOf = new Map(upgrades.flatMap((upgrade) => Object.entries(upgrade.materials).map(([key, item]) => [item.path, key])));
  const total = balance(upgrades.map((upgrade) => planCost(upgrade, fullPlan(upgrade))), new Map());
  let covered = 0;
  for (const dungeon of getSystems().resDungeons.filter((entry) => !entry.locked)) {
    const floors = dungeon.stages.map((stage) => floor(stage.index, Object.fromEntries(Object.entries(stage.averages).map(([path, amount]) => [keyOf.get(path) ?? path, amount])), stage.cost.num));
    const drops = new Set(floors.flatMap(({ yields }) => Object.keys(yields)));
    const needs = [
      ...[...total.items].filter(([key]) => drops.has(key)).map(([key, { need: amount }]) => need(key, amount)),
      ...total.exp.filter((pool) => pool.items.some(([key]) => drops.has(key))).map((pool) => need(pool.id, pool.exp, pool.items))
    ];
    const plan = farmRuns(floors, needs);
    const runs = new Map(plan.runs.map(({ index, runs }) => [index, runs]));
    const gain = ({ items }, less = null) => floors.reduce((sum, { index, yields }) => sum + ((runs.get(index) ?? 0) - (index === less ? 1 : 0)) * items.reduce((all, [key, worth]) => all + worth * (yields[key] ?? 0), 0), 0);
    assert.ok(needs.length && plan.total && !plan.unreachable.length, `dungeon ${dungeon.id}`);
    for (const entry of needs) assert.ok(gain(entry) >= entry.amount * (1 - 1e-6), `${dungeon.id}: ${entry.id}`);
    for (const { index } of plan.runs) assert.ok(needs.some((entry) => gain(entry, index) < entry.amount), `${dungeon.id}: floor ${index} has a run too many`);
    assert.equal(plan.cost, plan.total * 30);
    covered += needs.length;
  }
  assert.ok(covered > 10, `${covered} needs`);
});

test('the stored floors keep only what looks like one', () => {
  assert.deepEqual(parseFloors({ 2001: '03', x: '01', 2002: 5, 2004: 'top' }), { 2001: '03' });
  for (const junk of [null, [], 'x', 3]) assert.deepEqual(parseFloors(junk), {});
});
