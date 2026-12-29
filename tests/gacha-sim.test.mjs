import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import './ts-extension-hook.mjs';

const { freshState, parseRun, pullOnce, rulesOf: simRules } = await import('../src/lib/gacha-sim.ts');
const systems = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'normalized', 'systems.json'), 'utf8'));

/** The same numbers on every run (mulberry32). */
function seeded(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
function rulesOf(id) {
  const banner = [...systems.gacha, ...systems.textBanners].find((entry) => entry.id === id);
  const curve = systems.gachaOdds.find((entry) => entry.banners.some((covered) => covered.id === id));
  return { ...banner, ...simRules(banner, curve.pulls.map((row) => row.chance)) };
}
function run(rules, count, chosen = null, seed = 7) {
  const random = seeded(seed);
  const state = freshState();
  return Array.from({ length: count }, () => pullOnce(rules, state, chosen, random));
}

test('the simulator keeps every guarantee of the banners', () => {
  for (const [id, chosen] of [[2, null], [4, null], [11, 5010], [12, 5006], [21, null], [22, 5009], [23, 500901], [24, 5011], [25, 501101]]) {
    const rules = rulesOf(id);
    let since4 = 0;
    let missed = false;
    for (const pull of run(rules, 60_000, chosen)) {
      assert.ok(pull.at <= rules.pity5, `${id}: 5★ within ${rules.pity5}`);
      since4 = pull.rare >= 4 ? 0 : since4 + 1;
      assert.ok(since4 < rules.pity4, `${id}: 4★ within ${rules.pity4}`);
      // The 3★ pool also holds KPW-3 and RTW-5 (1★) and Piece (2★).
      assert.ok(pull.rare === 3 ? pull.member.rare <= 3 : pull.member.rare === pull.rare);
      if (pull.rare !== 5) continue;
      if (missed) assert.ok(pull.up, `${id}: the 5★ after a miss is the chosen one`);
      if (pull.up) assert.equal(pull.member.id, chosen);
      else assert.notEqual(pull.member.id, chosen ?? -1);
      missed = Boolean(rules.upRate) && !pull.up;
    }
  }
});

test('the simulator gives the consolidated rates the game states', () => {
  for (const id of [2, 4, 21, 22, 23]) {
    const rules = rulesOf(id);
    // "出现概率15%（包含保底综合概率18.09%）", "4★基础概率18.5%，每10抽必出1个4★及以上（含保底综合概率20.58%）"
    const stated = (rare) => [...rules.rates[rare].zh.matchAll(/([\d.]+)%/g)].map((match) => Number((Number(match[1]) / 100).toFixed(4)));
    const [five, [base4, four]] = [stated(5).at(-1), stated(4)];
    assert.ok(five > 0.02 && four > 0.15, `${id}: ${five} ${four}`);
    assert.equal(rules.rate4, base4);
    const pulls = run(rules, 400_000);
    const rate = (rare) => pulls.filter((pull) => pull.rare === rare).length / pulls.length;
    assert.ok(Math.abs(rate(5) - five) < 0.0008, `${id} 5★ ${rate(5)}`);
    assert.ok(Math.abs(rate(4) - four) < 0.002, `${id} 4★ ${rate(4)}`);
  }
});

test('half of the 5★ are the chosen character, and the other choice can still come', () => {
  const rules = rulesOf(11);
  assert.deepEqual(rules.featured.map((member) => member.id), [5004, 5010]);
  assert.deepEqual(rulesOf(12).featured.map((member) => member.id), [5006, 5011]);
  const fives = run(rules, 400_000, 5004).filter((pull) => pull.rare === 5);
  // 50% at first, certain after a miss: two of three.
  assert.ok(Math.abs(fives.filter((pull) => pull.up).length / fives.length - 2 / 3) < 0.015);
  assert.ok(fives.some((pull) => pull.member.id === 5010));
  const missed = fives.filter((pull) => !pull.up);
  assert.ok(Math.abs(missed.filter((pull) => pull.member.path.startsWith('/tidemarks/')).length / missed.length - 0.5 / 1.1) < 0.03);
});

test('the UP of the new banners come as often as their rules say', () => {
  for (const [id, up5] of [[22, 5009], [23, 500901]]) {
    const pulls = run(rulesOf(id), 400_000);
    const part = (rare) => {
      const all = pulls.filter((pull) => pull.rare === rare);
      return all.filter((pull) => pull.up).length / all.length;
    };
    // "出5★时50%为当期UP，若歪则下次5★必为当期UP": two of three. "100%必出当期UP汐痕": all.
    assert.ok(Math.abs(part(5) - (id === 22 ? 2 / 3 : 1)) < 0.015, `${id} 5★ ${part(5)}`);
    // "占4★产出50%"
    assert.ok(Math.abs(part(4) - 0.5) < 0.01, `${id} 4★ ${part(4)}`);
    for (const { member, rare, up } of pulls) {
      if (rare === 5) assert.equal(member.id === up5, up);
      else if (rare === 4) assert.equal(member.up, up);
      // "5★与4★均为纯角色（绝不歪汐痕）", and the other way round.
      if (rare > 3) assert.equal(member.path.startsWith('/characters/'), id === 22);
    }
  }
});

test('a stored run is taken up again only when it can come from the banner', () => {
  const run = { state: { since5: 12, since4: 3, guaranteed: true }, total: 82, four: 9, fives: [{ id: 5001, up: false, at: 70, key: 70 }] };
  assert.deepEqual(parseRun(JSON.parse(JSON.stringify(run)), 70, 10), run);
  assert.equal(parseRun({ ...run, state: { ...run.state, since5: 70 } }, 70, 10), null, 'past the hard pity');
  assert.equal(parseRun({ ...run, fives: [{ id: 5001, up: true, at: 71, key: 71 }] }, 70, 10), null);
  assert.equal(parseRun({ ...run, total: -1 }, 70, 10), null);
  for (const damaged of [null, 'x', {}, { ...run, fives: null }, { ...run, state: null }]) assert.equal(parseRun(damaged, 70, 10), null);
});
