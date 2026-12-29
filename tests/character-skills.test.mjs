import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const characters = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data/normalized/characters.json'), 'utf8'));
const hero = (id) => characters.find((entry) => entry.id === id);

test('every skill carries the cooldown of the skill table, and an Ultimate its energy', () => {
  const { ultimate, resonance } = hero(5004).skillGroups;
  assert.deepEqual([ultimate.cooldown, ultimate.energy], [20, 4]);
  assert.ok(resonance.every((entry) => entry.cooldown === 20 && entry.energy === 4 && entry.iconSrc));
  // Laimont's cooldown gets shorter with the fourth Reconstruction.
  assert.deepEqual(hero(4005).skillGroups.resonance.map((entry) => entry.cooldown), [20, 20, 20, 15, 15]);
  // Sacador's Ultimate has no cooldown in the table: nothing to show, not "0 seconds".
  assert.equal(hero(5003).skillGroups.ultimate.cooldown, null);
  for (const { raw, skillGroups } of characters) {
    for (const skill of [skillGroups.normal, skillGroups.skill].filter(Boolean)) {
      // A character without a table row (upcoming.ts) has no cooldown either: null, not a guess.
      if (raw) assert.ok(skill.cooldown > 0 && skill.energy === null, skill.dataName);
      else assert.ok(skill.cooldown === null && skill.energy === null, skill.dataName);
      // It is not told a second time in the text.
      assert.doesNotMatch(skill.description.zh, /冷却(?:时间)?\s*\d+秒/, skill.dataName);
    }
  }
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
  for (const { id, skillGroups } of characters.filter((entry) => entry.raw)) {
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
