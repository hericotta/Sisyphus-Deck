import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const characters = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data/normalized/characters.json'), 'utf8'));
const hero = (id) => characters.find((entry) => entry.id === id);

test('every skill carries the cooldown of the skill table, and an Ultimate its energy', () => {
  const { ultimate, resonance } = hero(5004).skillGroups;
  assert.deepEqual([ultimate.cooldown, ultimate.energy], [20, 100]);
  assert.ok(resonance.every((entry) => entry.cooldown === 20 && entry.energy === 100 && entry.iconSrc));
  // Laimont's cooldown gets shorter with the fourth Reconstruction.
  assert.deepEqual(hero(4005).skillGroups.resonance.map((entry) => entry.cooldown), [20, 20, 20, 15, 15]);
  // Sacador's Ultimate has no cooldown in the table: nothing to show, not "0 seconds".
  assert.equal(hero(5003).skillGroups.ultimate.cooldown, null);
  for (const { raw, skillGroups } of characters) {
    for (const skill of [skillGroups.normal, skillGroups.skill].filter(Boolean)) {
      // A character without a table row (upcoming.ts) has the cooldown of the skill object in the game package.
      if (raw) assert.ok(skill.cooldown > 0 && skill.energy === null, skill.dataName);
      else assert.deepEqual([skill.cooldown, skill.energy], [skill === skillGroups.normal ? 4 : 12, null], skill.dataName);
      // It is not told a second time in the text.
      assert.doesNotMatch(skill.description.zh, /冷却(?:时间)?\s*\d+秒/, skill.dataName);
    }
  }
});

test('the newer skill objects of the game package go before the cooldowns of the table', () => {
  // The table of 2026-12-01 says 3 and 9 seconds for Mikololo, his skill objects of 2026-12-31 say 5 and 13.
  const { normal, skill } = hero(5011).skillGroups;
  assert.deepEqual([normal.cooldown, skill.cooldown], [5, 13]);
});

test('the bar of an Ultimate starts and fills by the role, as the official demo shows', () => {
  const start = (id) => hero(id).skillGroups.ultimate.charge.start;
  // Fang, Severin, Heming, Zero, Sacador at the start of the battle in the video of Comicup 33.
  assert.deepEqual([5002, 5004, 4003, 5001, 5003].map(start), [40, 50, 60, 40, 60]);
  assert.deepEqual(hero(5001).skillGroups.ultimate.charge, { start: 40, perSecond: 2.5, perKill: 6 });
  // Serval stands for BattleRole 2, which the video does not show; the table of the second test has it.
  assert.deepEqual(hero(4001).skillGroups.ultimate.charge, { start: 50, perSecond: 2.5, perKill: 8 });
  for (const { id, raw, skillGroups: { normal, skill, ultimate, resonance } } of characters) {
    for (const entry of [ultimate, ...resonance]) {
      assert.equal(entry.energy, raw ? 100 : null, entry.dataName);
      assert.equal(Boolean(entry.charge), Boolean(raw), entry.dataName);
      assert.equal(entry.energyGain, null, entry.dataName);
    }
    assert.ok(normal.charge === null && skill.charge === null, `${id}`);
  }
  const gain = (id) => [hero(id).skillGroups.normal.energyGain, hero(id).skillGroups.skill.energyGain];
  assert.deepEqual([gain(5002), gain(5007), gain(5005)], [[6, 20], [6, 30], [3, 18]]);
  // Written into the package of 2026-12-31: Anthony, Oday, Coviello, Mikololo, and those without a table row.
  assert.deepEqual([3006, 3007, 5010, 5011].map(gain), [[3, 10], [5, 22], [3, 15], [3, 15]]);
  assert.deepEqual([3008, 4009, 5009, 5012].map(gain), [[3, 18], [3, 15], [3, 15], [3, 15]]);
  // The bundle has no skill object of Severin, and none is made up.
  assert.deepEqual(gain(5004), [null, null]);
});

test('every character has all skills: attack, skill, Ultimate and five Reconstructions', () => {
  for (const { id, raw, skillGroups, skills } of characters) {
    const { normal, skill, ultimate, resonance } = skillGroups;
    assert.equal(resonance.length, 5, `${id}`);
    for (const entry of [normal, skill, ultimate, ...resonance]) {
      assert.ok(entry?.skillId && (entry.iconSrc || !raw), `${id}: a skill is missing`);
      for (const locale of ['zh', 'vi', 'en', 'ja', 'ru']) assert.ok(entry.name[locale] && entry.description[locale], `${entry.dataName} ${locale}`);
    }
    assert.equal(new Set([normal, skill, ultimate, ...resonance].map((entry) => entry.skillId)).size, 8, `${id}: a skill is listed twice`);
    assert.deepEqual(skills.filter((entry) => entry.category === 'ultimate').map((entry) => entry.skillId), [ultimate.skillId]);
  }
  // Every Reconstruction has a name of its own (UI.HeroWarehouse.Synergy.Node).
  // The text map has none yet for Yuri, F., Luo Wuyuan and Farrar, so none is invented.
  const untitled = new Set([3008, 4009, 5009, 5012]);
  for (const { id, skillGroups } of characters.filter((entry) => entry.raw && !untitled.has(entry.id))) {
    for (const { node, level } of skillGroups.resonance) {
      for (const locale of ['zh', 'vi', 'en', 'ja', 'ru']) assert.ok(node[locale], `${id}: Reconstruction ${level} has no name in ${locale}`);
    }
  }
  // The names of Coviello's start at _Ultimate_1, one higher than everyone else's.
  assert.equal(hero(5010).skillGroups.ultimate.dataName, 'Coviello_Ultimate_1');
  assert.equal(hero(5010).skillGroups.resonance[0].dataName, 'Coviello_Ultimate_2');
});

test('the damage of AXE is based on his own Max HP', () => {
  const { normal, skill, ultimate, resonance } = hero(5006).skillGroups;
  for (const { description } of [normal, skill, ultimate, ...resonance]) {
    assert.match(description.vi, /HP Tối Đa của bản thân/);
    assert.doesNotMatch(description.vi, /HP Tối Đa của mục tiêu/);
    assert.match(description.en, /of his Max HP/);
  }
});
