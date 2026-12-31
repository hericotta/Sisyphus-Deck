import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { table } from './support/tables.mjs';

const json = (...parts) => JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', ...parts), 'utf8'));
const stages = json('normalized', 'stages.json');
const enemies = new Map(json('normalized', 'enemies.json').map((enemy) => [enemy.id, enemy]));
const { resDungeons, abyss } = json('normalized', 'systems.json');
const { battlefields, tables } = json('archive-overlay', 'stage-waves.json');
const { enemies: settings } = json('archive-overlay', 'enemy-settings.json');
const rows = new Map(table('Stage').map((row) => [row.ID, row]));

// Stages whose waves the package of 2026-12-31 changed, while the preview of the older table export stayed.
const CHANGED = [
  1002, 2007, 2012, 2013, 3004, 3006, 3007, 3008, 3010, 3011, 3012, 3014, 3015, 3016,
  4002, 4003, 4004, 4006, 4007, 4008, 4010, 4011, 4012, 4014, 4015, 4016, 4018, 4019, 4020
];

test('every battle of the story and the first Abyss route has its waves, with the enemies the game lists for it', () => {
  const battles = stages.filter((stage) => stage.stageType === 1 || stage.chapter.id === 1001);
  assert.equal(battles.length, 53);
  for (const stage of battles) {
    assert.ok(stage.waves.length, `stage ${stage.id}`);
  }
  const told = (stage) => [...new Set(rows.get(stage.id).MonsterPreview)].sort().join();
  const met = (stage) => [...new Set(stage.waves.flat().map((enemy) => String(enemy.id)))].sort().join();
  assert.deepEqual(battles.filter((stage) => met(stage) !== told(stage)).map((stage) => stage.id), CHANGED);
  // Two stages of the prologue are fought on the same battlefield.
  assert.equal(new Set(battles.map((stage) => stage.prefab)).size, 52);
});

test('the waves of a stage are those of its battlefield', () => {
  const shown = stages.filter((stage) => stage.waves.length);
  // Three settings have no enemy of their own: see SAME_AS in scripts/lib/waves.ts.
  const sameAs = { Main112Fang_data: 3001, Main112Ricochet_data: 3002, RDTalentBoss_data: 3122 };
  const count = (pairs) => pairs.reduce((sum, [id, number]) => ({ ...sum, [id]: (sum[id] ?? 0) + number }), {});
  for (const stage of shown) {
    const name = battlefields[stage.id];
    const [, kind, no] = stage.prefab.match(/(Main|Abyss)Stage(\d+)_SisyphusCorridor$/) ?? [];
    if (kind) assert.ok(name.startsWith(`MSM${kind}${no}`), `stage ${stage.id}`);
    assert.deepEqual(
      stage.waves.map((wave) => count(wave.map((enemy) => [enemy.id, enemy.count]))),
      tables[name].map((wave) => count(Object.entries(wave).map(([dataName, number]) => [sameAs[dataName] ?? settings[dataName].id, number]))),
      `stage ${stage.id}`
    );
    for (const monster of stage.monsters) {
      assert.equal(monster.count, stage.waves.flat().filter((enemy) => enemy.id === monster.id).reduce((sum, enemy) => sum + enemy.count, 0), `stage ${stage.id}`);
    }
  }
  // A battle at the place of the story comes before the one in the corridor of the ship.
  assert.equal(battlefields[3002], 'MSMMain2002_VicStreet3Day');
  assert.equal(battlefields[4003], 'MSMMain3003');
  // The spring event has no row in Stage: its fifteen stages and their hard versions are on /mini-games.
  const event = Object.keys(battlefields).map(Number).filter((id) => id > 10_000_000);
  assert.equal(event.length, 30);
  assert.deepEqual([...new Set(Object.values(battlefields))].sort(), Object.keys(tables).sort());
  // The other stages tell the story, or their spawn settings are not known.
  for (const stage of stages) if (!stage.waves.length) assert.ok(stage.monsters.every((monster) => monster.count === null), `stage ${stage.id}`);
});

test('the resource dungeons name their bosses, and the bosses their floors', () => {
  const bosses = { 2001: 3121, 2002: 3104, 2003: 3125, 2004: 3122, 2005: 3124 };
  assert.deepEqual(resDungeons.filter((dungeon) => dungeon.locked).map((dungeon) => dungeon.id), [2003, 2005]);
  for (const dungeon of resDungeons) {
    assert.deepEqual(dungeon.enemies.map((enemy) => enemy.id), [bosses[dungeon.id]], `dungeon ${dungeon.id}`);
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
  // Two more since 2026-12-31. They are fought on the battlefields of floors 9 and 10.
  assert.equal(floors.length, 12);
  for (const enemy of floors.flatMap((floor) => floor.enemies)) assert.ok(enemy.count > 0);
});
