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
  for (const { skillGroups } of characters) {
    for (const skill of [skillGroups.normal, skillGroups.skill].filter(Boolean)) {
      assert.ok(skill.cooldown > 0 && skill.energy === null, skill.dataName);
      // It is not told a second time in the text.
      assert.doesNotMatch(skill.description.zh, /冷却(?:时间)?\s*\d+秒/, skill.dataName);
    }
  }
});

test('the damage of AXE is based on his own Max HP', () => {
  const { normal, skill, ultimate, resonance } = hero(5006).skillGroups;
  for (const { description } of [normal, skill, ultimate, ...resonance]) {
    assert.match(description.vi, /HP Tối Đa của bản thân/);
    assert.doesNotMatch(description.vi, /HP Tối Đa của mục tiêu/);
    assert.match(description.en, /of his Max HP/);
  }
});
