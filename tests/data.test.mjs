import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const DATA = path.join(process.cwd(), 'data', 'normalized');
const read = (name) => JSON.parse(fs.readFileSync(path.join(DATA, name), 'utf8'));

const meta = read('meta.json');
const tables = read('tables-index.json');
const characters = read('characters.json');
const tidemarks = read('tidemarks.json');
const skills = read('skills.json');
const equipment = read('equipment.json');
const items = read('items.json');
const enemies = read('enemies.json');
const buffs = read('buffs.json');
const recipes = read('recipes.json');
const stages = read('stages.json');
const story = read('story.json');
const search = read('search-index.json');
const upcoming = read('upcoming.json');

test('source inventory is complete and valid', () => {
  assert.equal(tables.length, 160);
  // 2026-12-28 data refresh: the newest game export has 15,266 records (was 14,843).
  assert.equal(tables.reduce((sum, table) => sum + table.records, 0), 15266);
  assert.equal(new Set(tables.map((table) => table.name)).size, tables.length);
  assert.equal(tables.filter((table) => table.empty).length, 6);
  assert.equal(tables.reduce((sum, table) => sum + table.duplicateIds, 0), 0);
});

test('module counts match metadata', () => {
  assert.equal(characters.length, 22);
  assert.equal(tidemarks.length, 20);
  assert.equal(skills.length, 279);
  assert.equal(equipment.length, 54);
  // 2026-12-28 data refresh: 7 more items (367); the in-game list is unchanged at 165.
  // The 33 boxes and packs only the text map names are listed since 2026-12-29: 400.
  assert.equal(items.length, 400);
  assert.equal(items.filter((item) => item.inGame).length, 165);
  assert.equal(enemies.length, 59);
  assert.equal(buffs.length, 9);
  assert.equal(recipes.length, 72);
  assert.equal(stages.length, 108);
  assert.equal(story.length, 977);
  assert.equal(search.length, meta.counts.searchDocs);
  assert.equal(meta.counts.tableRecords, 15266);
  assert.equal(meta.counts.tidemarks, tidemarks.length);
  assert.equal(meta.counts.stages, stages.length);
});

test('every box and pack of the text map is listed as a box, with what it holds', () => {
  const packs = items.filter((item) => !item.inGame && /^Box\./.test(item.name.key));
  assert.equal(packs.length, 33);
  for (const pack of packs) assert.ok(pack.category === 'box' && pack.description?.vi && pack.description.en, pack.name.zh);
});

test('upcoming entries show the skills, talents and effects the text map has, and no text of another character', () => {
  const LOCALES = ['zh', 'vi', 'en', 'ja', 'ru'];
  const complete = (text) => LOCALES.every((locale) => text[locale] || (locale !== 'vi' && locale !== 'en' && text.zh));
  const hero = (id) => upcoming.characters.find((row) => row.id === id);
  for (const id of [4009, 5009]) {
    const { skills: own, talents } = hero(id);
    assert.deepEqual(own.map((skill) => `${skill.slot}${skill.tier ?? ''}`), ['normal', 'skill', 'ultimate0', 'ultimate1', 'ultimate2', 'ultimate3', 'ultimate4', 'ultimate5']);
    assert.equal(talents.length, 2);
    for (const entry of [...own, ...talents]) assert.ok(complete(entry.name) && complete(entry.description), entry.name.zh);
  }
  for (const id of [500901, 501001, 501101]) {
    const { equipDesc } = upcoming.tidemarks.find((row) => row.id === id);
    assert.deepEqual(equipDesc.map((row) => row.tier), [0, 1, 2, 3, 4, 5]);
    assert.ok(equipDesc.every((row) => complete(row.value)));
  }
  // Heroinfo.4007 is an old profile of Ricochet, not of Kongsu.
  assert.deepEqual(hero(4007).profile, []);
  assert.ok(hero(5009).profile.length > 0);
});

test('splash assets are public R2 URLs from the registry, with placeholder fallback data', () => {
  const registry = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'assets', 'splash-registry.json'), 'utf8'));
  assert.equal(meta.counts.splashFiles, registry.assets.length);
  const slot = (base, scope, mode) =>
    registry.assets.find((entry) => entry.base === base && entry.scope === scope && entry.mode === mode)?.path ?? null;
  const axe = characters.find((row) => row.id === 5006);
  assert.equal(axe.assets.animatedSrc, slot('AXE', 'character', 'dynamic'));
  assert.equal(axe.assets.subAnimatedSrc, slot('AXE', 'tidemark', 'dynamic'));
  const serval = characters.find((row) => row.id === 4001);
  assert.equal(serval.assets.animatedSrc, slot('Serval', 'character', 'dynamic'));
  assert.equal(serval.assets.staticSrc, slot('Serval', 'character', 'static'));
  const piece = characters.find((row) => row.id === 3003);
  assert.equal(piece.assets.animatedSrc, null);
  // No splash art exists for Piece; the farewell scene photo stands in as the static art.
  assert.equal(slot('Piece', 'character', 'static'), null);
  assert.equal(piece.assets.staticSrc, slot('Piece', 'character', 'photo'));
  assert.match(piece.assets.staticSrc, /\/photos\/farewell_photo_Piece\.webp$/);
  const andoniTide = tidemarks.find((row) => row.id === 300301);
  assert.equal(andoniTide.assets.subStaticSrc, slot('Andoni', 'tidemark', 'static'));
  assert.equal(andoniTide.assets.subAnimatedSrc, null);
  const odayTide = tidemarks.find((row) => row.id === 400301);
  assert.equal(odayTide.assets.subAnimatedSrc, slot('Oday', 'tidemark', 'dynamic'));
  assert.equal(odayTide.assets.subStaticSrc, slot('Oday', 'tidemark', 'static'));
  const opray = characters.find((row) => row.id === 4002);
  assert.match(opray.assets.staticSrc, /^https:\/\/pub-[0-9a-f]+\.r2\.dev\/Opray_FullArt-T\.png$/);
  assert.match(opray.assets.animatedSrc, /\/Opray_idle\.webp$/);
});

test('entity identities are unique', () => {
  assert.equal(new Set(items.map((row) => row.slug)).size, items.length);
  assert.equal(new Set(recipes.map((row) => `${row.kind}|${row.id}`)).size, recipes.length);
  assert.equal(new Set(story.map((row) => `${row.kind}|${row.id}`)).size, story.length);
  assert.equal(new Set(search.map((row) => row.key)).size, search.length);
});

test('records preserve provenance', () => {
  for (const [label, rows] of [
    ['characters', characters],
    ['skills', skills],
    ['equipment', equipment],
    ['items', items],
    ['enemies', enemies],
    ['buffs', buffs],
    ['recipes', recipes],
    ['stages', stages],
    ['story', story]
  ]) {
    for (const row of rows) {
      assert.ok(row.provenance?.sourceFile, `${label} ${row.id} has no sourceFile`);
      assert.notEqual(row.provenance?.originalId, undefined, `${label} ${row.id} has no originalId`);
    }
  }
});

test('stages expose unresolved monster notes instead of guessing', () => {
  for (const stage of stages) {
    assert.ok(Array.isArray(stage.monsters));
    const unresolved = stage.monsters.filter((monster) => !monster.resolved);
    assert.equal(stage.counts.unresolvedMonsters, unresolved.length);
    if (unresolved.length) {
      assert.ok(stage.notes.some((note) => note.includes('MonsterPreview')));
    }
  }
});

test('the lists and single records the server reads hold the same data as the whole files', () => {
  // List row and own file together are the record, without the fields that only describe the source.
  const joined = (row, file) => ({ ...row, ...(fs.existsSync(path.join(DATA, file)) ? read(file) : {}) });
  const heroRows = read('split/characters.json');
  assert.equal(heroRows.length, characters.length);
  for (const [index, { raw, provenance, ...hero }] of characters.entries()) {
    const row = heroRows[index];
    for (const field of ['levels', 'voices', 'storyChapters', 'skillGroups', 'raw']) assert.ok(!(field in row), `${field} in the list`);
    assert.deepEqual(joined(row, `split/characters/${hero.id}.json`), hero);
  }
  const storyRows = read('split/story.json');
  assert.equal(storyRows.length, story.length);
  for (const [index, { raw, provenance, ...entry }] of story.entries()) {
    const { lineCount, ...row } = storyRows[index];
    assert.ok(!('lines' in row), 'lines in the list');
    assert.equal(lineCount, entry.lines.length);
    assert.deepEqual({ lines: [], ...joined(row, `split/story/${entry.slug}.json`) }, entry);
  }
});

test('a character with chapters is found by the words of the chapters', () => {
  const docs = new Map(search.map((doc) => [doc.path, doc]));
  for (const hero of characters) {
    const chapters = hero.storyChapters.filter((chapter) => chapter.text?.vi);
    if (!chapters.length) continue;
    assert.equal(hero.story, null, `${hero.id} also has the old text in one piece`);
    const text = JSON.stringify(docs.get(hero.path));
    for (const chapter of chapters) {
      // The first words of its first long line.
      const words = chapter.text.vi.split('\n').map((line) => line.split('"').find((part) => part.length > 40)).find(Boolean);
      if (words) assert.ok(text.includes(words.replace(/\s+/g, ' ').trim().slice(0, 40)), `${hero.id} chapter ${chapter.level}`);
    }
  }
});
