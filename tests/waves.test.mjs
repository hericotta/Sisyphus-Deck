import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { table } from './support/tables.mjs';

const json = (...parts) => JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', ...parts), 'utf8'));
const stages = json('normalized', 'stages.json');
const enemies = new Map(json('normalized', 'enemies.json').map((enemy) => [enemy.id, enemy]));
const { resDungeons, abyss } = json('normalized', 'systems.json');
const { tables } = json('archive-overlay', 'stage-waves.json');
const rows = new Map(table('Stage').map((row) => [row.ID, row]));

test('every battle of the story and the first Abyss route has its waves, with the enemies the game lists for it', () => {
  const battles = stages.filter((stage) => stage.stageType === 1 || stage.chapter.id === 1001);
  assert.equal(battles.length, 53);
  for (const stage of battles) {
    assert.ok(stage.waves.length, `stage ${stage.id}`);
    assert.deepEqual(new Set(stage.waves.flat().map((enemy) => String(enemy.id))), new Set(rows.get(stage.id).MonsterPreview), `stage ${stage.id}`);
  }
  // Two stages of the prologue are fought on the same battlefield.
  assert.equal(new Set(battles.map((stage) => stage.prefab)).size, 52);
});

test('the waves of a stage are those of its battlefield', () => {
  const shown = stages.filter((stage) => stage.waves.length);
  const names = new Set();
  for (const stage of shown) {
    const [, kind, name] = stage.prefab.match(/(Main|Abyss|ResDungeon)(?:Stage)?(\w+)_SisyphusCorridor$/);
    names.add(`MSM${kind}${name}`);
    const given = stage.waves.map((wave) => Object.fromEntries(wave.map((enemy) => [enemies.get(enemy.id).dataName, enemy.count])));
    assert.deepEqual(given, tables[`MSM${kind}${name}`], `stage ${stage.id}`);
    for (const monster of stage.monsters) {
      assert.equal(monster.count, stage.waves.flat().filter((enemy) => enemy.id === monster.id).reduce((sum, enemy) => sum + enemy.count, 0), `stage ${stage.id}`);
    }
  }
  assert.deepEqual([...names].sort(), Object.keys(tables).sort());
  // The other stages tell the story, or their spawn settings are not known.
  for (const stage of stages) if (!stage.waves.length) assert.ok(stage.monsters.every((monster) => monster.count === null), `stage ${stage.id}`);
});

test('the open resource dungeons name their bosses, and the bosses their floors', () => {
  const bosses = { 2001: [20011, 20012], 2002: [20021], 2004: [20041] };
  for (const dungeon of resDungeons) {
    assert.equal(dungeon.locked, !(dungeon.id in bosses), `dungeon ${dungeon.id}`);
    assert.deepEqual(dungeon.enemies.map((enemy) => enemy.id).sort(), bosses[dungeon.id] ?? []);
    for (const floor of dungeon.stages) {
      const stage = stages.find((entry) => entry.id === floor.id);
      assert.deepEqual(stage.monsters.map((enemy) => enemy.id), dungeon.enemies.map((enemy) => enemy.id), `floor ${floor.id}`);
    }
    for (const { id } of dungeon.enemies) assert.deepEqual(enemies.get(id).stages.map((stage) => stage.id), dungeon.stages.map((floor) => floor.id));
  }
});

test('the Abyss tells how many of each enemy a floor has', () => {
  const [survey] = abyss.routes;
  const floors = survey.tower.stages;
  assert.equal(floors.length, 10);
  for (const enemy of floors.flatMap((floor) => floor.enemies)) assert.ok(enemy.count > 0);
});
