import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { register } from 'node:module';

register('./ts-extension-hook.mjs', import.meta.url);

const { R2_PUBLIC_BASE } = await import('../src/lib/assets.ts');
const { NODE, ROMAN, SHARDS, SPLINTERS, STAT_ICON, TREES, roundHead, rosterPlate, shardCut } = await import('../src/lib/hero-screen.ts');

const read = (file) => JSON.parse(fs.readFileSync(new URL(`../data/${file}`, import.meta.url), 'utf8'));
const characters = Object.values(read('normalized/characters.json')).map((entry) => ({ ...entry, detail: read(`normalized/split/characters/${entry.id}.json`) }));

test('every picture of the character screen exists on R2', () => {
  const keys = new Set(read('assets/r2-objects.json').objects.map((object) => `${R2_PUBLIC_BASE}/${object.key}`));
  const wanted = [
    ...Object.values(NODE), ...Object.values(STAT_ICON),
    ...SPLINTERS.map((entry) => entry.src), ...SHARDS.flatMap((shard) => [shard.glass.src, shard.glow.src]),
    ...characters.flatMap((entry) => [
      rosterPlate(entry.rareLevel),
      ...(entry.assets.avatarSrc ? [roundHead(entry.assets)] : []),
      ...(entry.detail.shardArt ? SHARDS.map((shard) => shardCut(entry.id, shard.cut)) : [])
    ])
  ];
  assert.deepEqual(wanted.filter((url) => !keys.has(url)), []);
  // Everyone with a table row, and three of the characters who are in the texts alone.
  assert.deepEqual(characters.filter((entry) => entry.detail.shardArt).map((entry) => entry.id), characters.filter((entry) => entry.raw || [3008, 4009, 5009].includes(entry.id)).map((entry) => entry.id));
});

test('the tree has a place for each talent, and a line for each talent that needs another', () => {
  const listed = characters.filter((entry) => entry.raw);
  assert.equal(listed.length, 22);
  assert.deepEqual([...new Set(listed.map((entry) => entry.role.key))].sort(), Object.keys(TREES).sort());
  // Without a table row: the four talents whose texts are written, in places every tree has.
  for (const { detail } of characters.filter((entry) => !entry.raw)) {
    for (const { Slot } of detail.talents) assert.ok(Object.values(TREES).every(({ nodes }) => nodes[Slot]), `talent ${Slot}`);
  }
  for (const { id, role, detail } of listed) {
    const { nodes } = TREES[role.key];
    const slotOf = new Map(detail.talents.map((talent) => [talent.ID, talent.Slot]));
    assert.deepEqual([...slotOf.values()].sort((a, b) => a - b), Object.keys(nodes).map(Number), `character ${id}`);
    for (const talent of detail.talents) {
      for (const before of talent.PreNodes ?? []) assert.equal(nodes[talent.Slot].from, slotOf.get(before), `character ${id}, talent ${talent.Slot}`);
    }
  }
});

test('the shards hold the Ultimate and every tier of the Reconstruction', () => {
  for (const { id, detail } of characters) {
    assert.ok(detail.skillGroups.ultimate && detail.skillGroups.normal && detail.skillGroups.skill, `character ${id}`);
    assert.deepEqual(detail.skillGroups.resonance.map((row) => row.level), ROMAN.map((_, index) => index + 1), `character ${id}`);
    assert.ok(detail.skillGroups.resonance.every((row) => row.skillId), `character ${id}`);
  }
});
