import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const systems = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'normalized', 'systems.json'), 'utf8'));
const hasText = (value) => Boolean(value && (value.zh || value.vi || value.en));

test('tower-defense expedition is built from UI.TDGame strings with vi/en for what the page shows', () => {
  const ex = systems.expedition;
  assert.ok(hasText(ex.name));
  assert.equal(ex.stages.length, 7);
  assert.equal(ex.challenges.length, 3);
  for (const challenge of ex.challenges) assert.equal(challenge.boss.phases.length, 4);
  assert.equal(ex.crew.length, 8);
  for (const member of ex.crew) assert.match(member.path, /^\/characters\/\d+$/);
  assert.equal(ex.breakthroughs.items.length, 74);
  const shown = [ex.name, ex.rules, ...ex.stages.flatMap((s) => [s.name, s.intro]), ...ex.breakthroughs.items.flatMap((i) => [i.name, i.description])];
  for (const value of shown) {
    assert.ok(value.vi && value.en, `${value.key} lacks vi/en`);
    assert.doesNotMatch(value.vi + value.en, /[一-鿿]/, `${value.key} has untranslated Chinese`);
  }
});

test('resource dungeons list their stages and flag locked entries', () => {
  const dungeons = systems.resDungeons;
  assert.equal(dungeons.length, 5);
  assert.deepEqual(dungeons.map((d) => d.stages.length), [5, 5, 6, 5, 6]);
  assert.deepEqual(dungeons.filter((d) => d.locked).map((d) => d.id), [2003, 2005]);
  for (const dungeon of dungeons) {
    assert.ok(hasText(dungeon.workingName), `${dungeon.id} has no working name`);
    for (const stage of dungeon.stages) assert.equal(stage.path, `/stages/${stage.id}`);
  }
});
