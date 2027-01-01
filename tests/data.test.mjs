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
  // 2027-01-01: the later build's rows of Yuri, F., Luo Wuyuan and Farrar (1,079), their four letters and two Tidemark echoes.
  assert.equal(tables.reduce((sum, table) => sum + table.records, 0), 16351);
  assert.equal(new Set(tables.map((table) => table.name)).size, tables.length);
  assert.equal(tables.filter((table) => table.empty).length, 6);
  assert.equal(tables.reduce((sum, table) => sum + table.duplicateIds, 0), 0);
});

test('module counts match metadata', () => {
  // Yuri, F., Luo Wuyuan and Farrar now have the rows of the later build, with the 22.
  assert.equal(characters.length, 26);
  assert.equal(characters.filter((hero) => hero.raw).length, 26);
  assert.equal(tidemarks.length, 24);
  assert.equal(tidemarks.filter((card) => card.raw).length, 22);
  assert.equal(skills.length, 311);
  assert.equal(equipment.length, 54);
  // 2026-12-28 data refresh: 7 more items (367); the in-game list is unchanged at 165.
  // The 33 boxes and packs only the text map names are listed since 2026-12-29: 400.
  // The 4 rebate vouchers (Useable.390201–390204) of the top-up texts are listed with them: 404.
  // 2026-12-31 data refresh: 6 materials and 2 packs more, 412.
  // 2027-01-01: the four letters, and the echoes of 幕上春开 and 休庭日, are rows of Goods: 171.
  assert.equal(items.length, 412);
  assert.equal(items.filter((item) => item.inGame).length, 171);
  // 59 have a row in Monster; the 23 that only the text map names are listed with them since 2026-12-31.
  assert.equal(enemies.length, 82);
  assert.equal(enemies.filter((enemy) => enemy.raw).length, 59);
  assert.equal(buffs.length, 9);
  assert.equal(recipes.length, 72);
  assert.equal(stages.length, 108);
  // 18 scripts of the 2026-12-31 package are new (the withheld line is restored).
  // 2027-01-01: the 107 voice lines of Yuri, F., Luo Wuyuan and Farrar that the tables name: 1102.
  assert.equal(story.length, 1102);
  assert.equal(search.length, meta.counts.searchDocs);
  assert.equal(meta.counts.tableRecords, 16351);
  assert.equal(meta.counts.tidemarks, tidemarks.length);
  assert.equal(meta.counts.stages, stages.length);
});

test('every box and pack of the text map is listed as a box, with what it holds', () => {
  const packs = items.filter((item) => !item.inGame && /^Box\./.test(item.name.key));
  assert.equal(packs.length, 35);
  for (const pack of packs) assert.ok(pack.category === 'box' && pack.description?.vi && pack.description.en, pack.name.zh);
});

test('Yuri, F., Luo Wuyuan and Farrar have the rows of the later build', () => {
  const LOCALES = ['zh', 'vi', 'en', 'ja', 'ru'];
  const complete = (text) => text && LOCALES.every((locale) => text[locale]);
  const written = characters.filter((hero) => !hero.raw);
  assert.deepEqual(written.map((hero) => hero.id), []);
  const promoted = characters.filter((hero) => [3008, 4009, 5009, 5012].includes(hero.id)).sort((a, b) => a.id - b.id);
  assert.deepEqual(promoted.map((hero) => hero.id), [3008, 4009, 5009, 5012]);
  assert.deepEqual(promoted.map((hero) => hero.levels.length), [80, 80, 80, 80]);
  assert.deepEqual(promoted.map((hero) => hero.voices.length), [23, 23, 33, 28]);
  for (const hero of promoted) {
    assert.ok(hero.role && hero.formation && hero.damage, hero.id);
    assert.equal(hero.talents.length, 14, hero.id);
    for (const talent of hero.talents.filter((row) => row.NodeType === 3)) assert.ok(complete(talent.name) && complete(talent.description), talent.name?.zh);
  }
  assert.deepEqual(promoted.flatMap((hero) => hero.outfits.map((outfit) => outfit.id)).sort(), [300801, 400901, 500901, 500902, 501201, 501202]);
  // Coviello and Mikololo still have no Tidemark row. Luo Wuyuan's and Farrar's do.
  const cards = tidemarks.filter((card) => !card.raw);
  assert.deepEqual(cards.map((card) => [card.id, card.hero.id]).sort(), [[501001, 5010], [501101, 5011]]);
  for (const { equipDesc } of cards) {
    assert.deepEqual(equipDesc.map((row) => row.tier), [0, 1, 2, 3, 4, 5]);
    assert.ok(equipDesc.every((row) => complete(row.value)));
  }
  for (const id of [500901, 501201]) {
    const card = tidemarks.find((row) => row.id === id);
    assert.equal(card.levels.length, 80, id);
    assert.equal(card.equipDesc.length, 6, id);
  }
});

test('an ID that starts with 4 or 5 belongs to a character or Tidemark of that rarity', () => {
  // upcoming.ts takes the rarity of an entry without a table row from its ID.
  const rows = [...characters, ...tidemarks].filter((row) => row.raw && /^[45]/.test(String(row.id)));
  assert.ok(rows.length > 25);
  for (const row of rows) assert.equal(row.rareLevel, Number(String(row.id)[0]), row.path);
});

test('the first clear of stage 0-3 gives three characters, and their pages say so', () => {
  const giving = stages.filter((stage) => stage.rewards.characters.length);
  assert.deepEqual(giving.map((stage) => [stage.stageIndex, stage.rewards.characters.map((hero) => hero.id)]), [['0-3', [4002, 3005, 4003]]]);
  const free = characters.filter((hero) => hero.freeFrom);
  assert.deepEqual(free.map((hero) => hero.id).sort(), [3005, 4002, 4003]);
  for (const hero of free) assert.equal(hero.freeFrom.path, '/stages/1003');
});

test('each chapter after the first names the stage that opens it', () => {
  const opens = new Map(stages.filter((stage) => stage.chapter.number).map((stage) => [stage.chapter.id, stage.chapter.after?.stageIndex ?? null]));
  assert.deepEqual([...opens], [[1, null], [2, '0-9'], [3, '1-14'], [4, '2-17']]);
});

test('the Affinity bonus of a character grows with every level', () => {
  const rows = characters.map((hero) => hero.affinityStats).filter((list) => list.length);
  const early = rows.filter((list) => list.length === 6);
  const full = rows.filter((list) => list.length === 70);
  assert.equal(early.length, 21);
  assert.equal(full.length, 4);
  for (const list of early) assert.deepEqual(list.map((row) => row.Level), [2, 3, 4, 5, 6, 7]);
  for (const list of full) assert.deepEqual(list.map((row) => row.Level), Array.from({ length: 70 }, (_, index) => index + 1));
  for (const list of rows) {
    for (const field of ['AttrTypeAtt', 'AttrTypeHp', 'AttrTypeDef']) assert.ok(list.every((row, index) => !index || row[field] > list[index - 1][field]));
  }
});

test('upcoming entries have no skills or effects yet, and no text of another character', () => {
  const ids = (rows) => rows.map((row) => row.id).sort();
  assert.deepEqual([ids(upcoming.characters), ids(upcoming.tidemarks)], [[4007, 4008, 5008], [300701, 500701, 500801]]);
  // Heroinfo.4007 is an old profile of Ricochet, not of Kongsu.
  assert.deepEqual(upcoming.characters.find((row) => row.id === 4007).profile, []);
});

test('enemies that only the text map names have pages like the others, without the numbers no table gives', () => {
  const written = enemies.filter((row) => !row.raw);
  assert.deepEqual(
    written.map((row) => row.id),
    [1014, 1015, 1016, 1017, 1018, 1019, 1020, 1021, 2016, 2017, 3101, 3102, 3103, 3104, 3111, 3112, 3113, 3121, 3122, 3123, 3124, 3125, 3128]
  );
  assert.equal('enemies' in upcoming, false);
  for (const row of written) {
    assert.ok(row.description || row.skills.length, row.path);
    assert.deepEqual([row.rating, row.levels, row.drops], [null, [], []], row.path);
    // Resistances and speed come from the game's own settings.
    assert.ok(row.unit, row.path);
    for (const skill of row.skills) assert.ok(skill.name && skill.description, `${row.path}: ${skill.id}`);
  }
  // Skills the texts describe and the row of the enemy does not list.
  assert.deepEqual(enemies.flatMap((row) => row.skills.filter((skill) => skill.upcoming).map((skill) => skill.id)), [101202, 201102]);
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
  assert.equal(piece.assets.animatedSrc, slot('Piece', 'character', 'dynamic'));
  assert.match(piece.assets.animatedSrc, /\/spine-gif\/Tachie_Piece\.gif$/);
  // No splash art exists for Piece; the farewell scene photo stands in as the static art.
  assert.equal(slot('Piece', 'character', 'static'), null);
  assert.equal(piece.assets.staticSrc, slot('Piece', 'character', 'photo'));
  assert.match(piece.assets.staticSrc, /\/photos\/farewell_photo_Piece\.webp$/);
  const andoniTide = tidemarks.find((row) => row.id === 300301);
  assert.equal(andoniTide.assets.subStaticSrc, slot('Andoni', 'tidemark', 'static'));
  assert.equal(andoniTide.assets.subAnimatedSrc, slot('Andoni', 'tidemark', 'dynamic'));
  assert.match(andoniTide.assets.subAnimatedSrc, /\/spine-gif\/Tachie_AndoniSub1\.gif$/);
  const odayTide = tidemarks.find((row) => row.id === 400301);
  assert.equal(odayTide.assets.subAnimatedSrc, slot('Oday', 'tidemark', 'dynamic'));
  assert.equal(odayTide.assets.subStaticSrc, slot('Oday', 'tidemark', 'static'));
  const opray = characters.find((row) => row.id === 4002);
  assert.match(opray.assets.staticSrc, /^https:\/\/pub-[0-9a-f]+\.r2\.dev\/Opray_FullArt-T\.png$/);
  assert.match(opray.assets.animatedSrc, /\/Opray_idle\.webp$/);
  // Tidemarks with no table row (upcoming.ts) ship no FullArt-T, so their landscape
  // splash is rendered from the spine: a still frame and an animated WebP from the
  // media library. Luo Wuyuan's card art is named WuyuanLuo, not its LuWuyuan base.
  const coviello = tidemarks.find((row) => row.id === 501001);
  assert.match(coviello.assets.subStaticSrc, /\/spine-still\/Tachie_CovielloSub1\.webp$/);
  assert.match(coviello.assets.subAnimatedSrc, /\/spine-anim\/Tachie_CovielloSub1\.webp$/);
  const luwuyuan = tidemarks.find((row) => row.id === 500901);
  assert.match(luwuyuan.assets.subStaticSrc, /\/spine-still\/Tachie_WuyuanLuoSub1\.webp$/);
  assert.match(luwuyuan.assets.subAnimatedSrc, /\/spine-anim\/Tachie_WuyuanLuoSub1\.webp$/);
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
