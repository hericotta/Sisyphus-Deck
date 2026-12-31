import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { table } from './support/tables.mjs';
import { register } from 'node:module';
import { readCrewTalks, readTextMessages } from '../scripts/lib/conversations.ts';
import { readStoryFiles } from '../scripts/lib/story-files.ts';
import { storyScriptReader } from '../scripts/lib/story-scripts.ts';
import { correctedLines, renamedLines } from '../scripts/lib/story-speakers.ts';
import { editLines } from '../scripts/archive/story-edits.ts';

register('./ts-extension-hook.mjs', import.meta.url);

const { getCharacterScripts, getScriptGroup, getStageScripts, getStoryContents, scriptBlocks } = await import(
  '../src/lib/server/story.ts'
);

const read = (name) => JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'normalized', name), 'utf8'));
const story = read('story.json');
const scripts = story.filter((entry) => entry.script);
const conversations = story.filter((entry) => entry.cast);
const byPath = new Map(scripts.map((entry) => [entry.path, entry]));
const HAN = /\p{Script=Han}/u;

test('a script is read into speakers, scenes, music and its place in the game', () => {
  const text = (zh) => ({ key: null, zh, vi: `vi:${zh}`, en: `en:${zh}` });
  const hero = { id: 1, name: text('甲'), dataName: 'Jia_Data', path: '/characters/1', assets: { avatarSrc: 'avatar/Jia' } };
  const readScript = storyScriptReader({
    overlay: {
      chapters: [
        {
          fileName: '1002bb',
          bg: 'Deck',
          bgm: '(AVG_bgm)Theme',
          lines: [
            { label: null, type: 'DI', text: 'one', bg: 'Deck' },
            { label: '？？？', type: 'DI', text: 'two', art: 'Jia' },
            { label: '？？？', type: 'DI', text: 'three', art: 'Npcsailor' },
            { label: '甲', type: 'DI', text: 'four', art: 'Npcsailor', bg: 'Deck' },
            { label: '乙,研究员', type: 'DI', text: 'five', art: 'NPCB', bg: 'Missing' },
            { label: '乙,研究员', type: 'DI', text: 'six', art: 'NPCOther' },
            { label: '乙,研究员', type: 'DI', text: 'seven', art: 'NPCB', bg: 'Cabin' },
            { label: '{Player}', type: 'DI', text: 'eight' },
            { label: null, type: 'OP', text: 'nine {Player}' }
          ]
        }
      ],
      extraChapters: []
    },
    characters: [hero],
    stages: [{ id: 1002, path: '/stages/1002', stageIndex: '1-2', name: text('stage'), chapter: { id: 7 }, avgIds: ['1002bb'] }],
    affinityRows: [{ Story: 'JiaHobbyLevel1', HeroID: 1, Level: 1 }],
    localize: text,
    lineTranslations: { '1002bb:3': { zh: 'four', vi: 'vi:other' } },
    heroBrief: ({ id }) => ({ id }),
    art: { mediaSrc: (family, name) => (!name || name === 'Missing' ? null : `${family}/${name}`) }
  });

  const { lines, bgSrc, heroes, script } = readScript('1002bb');
  assert.deepEqual(lines.map((line) => line.type), ['narration', ...Array(7).fill('speech'), 'choice']);
  assert.deepEqual(lines.map((line) => line.who), [null, 0, 1, 2, 3, 3, 3, 4, 4], 'one voice per name and hidden sprite');
  assert.deepEqual(
    script.cast.map(({ iconSrc, path: link, player }) => [iconSrc, link, Boolean(player)]),
    [
      ['avatar/Jia', null, false], // a hidden name shows its portrait, but not who it is
      [null, null, false], // the stand-in sprite is nobody's portrait
      ['avatar/Jia', '/characters/1', false],
      ['head/NPCB', null, false], // the sprite lit most often for the name
      ['head/Player', null, true]
    ]
  );
  assert.equal(script.cast[3].name.zh, '乙 · 研究员');
  assert.deepEqual(lines.map((line) => line.sceneSrc ?? null).filter(Boolean), ['scenes/Deck', 'scenes/Cabin'], 'a scene is shown once');
  assert.equal(lines[8].textValue.en, 'en:nine Navigator');
  assert.deepEqual([lines[3].textValue.vi, lines[3].textValue.en], ['vi:other', 'en:four'], 'a line can have a wording of its own');
  assert.equal(bgSrc, 'scenes/Deck');
  assert.deepEqual(heroes, [{ id: 1 }]);
  assert.equal(script.bgmSrc, 'bgm/Theme');
  assert.equal(script.part, 'before');
  assert.deepEqual([script.stage.id, script.stage.index, script.stage.chapterId, script.affinity], [1002, '1-2', 7, null]);

  assert.deepEqual(readScript('JiaHobbyLevel1').script.affinity, { heroId: 1, level: 1 });
  assert.deepEqual(readScript('JiaHobbyLevel1').lines, [], 'a script without an overlay has no lines');
});

/** Scripts whose first scene is not among the pictures of the game that the bucket has. */
const SCENE_WITHOUT_PICTURE = new Set([
  '1002ab', 'LuWuyuanHobbyLevel0', 'LuWuyuanHobbyLevel1',
  'A1N03ps', 'A1N04ps', 'A1N06ps', 'A1N07ps', 'A1N09ps', 'A1N10ps', 'A1N13ps', 'A1N15ps'
]);

test('every script has lines, translated speakers and a scene', () => {
  // 18 are new in the package of 2026-12-31: 9 of the spring event, 9 of characters.
  assert.equal(scripts.length, 137);
  for (const { path: at, subtitle, lines, script, bgSrc } of scripts) {
    assert.ok(lines.length, `${at}: no lines`);
    // The other version's scenes on land have no picture on the bucket, and neither have the new ones of
    // 2026-12-31 (SCENE_WITHOUT_PICTURE); the tutorial's play over the town itself, and avg-1 on a black screen.
    const noPicture = SCENE_WITHOUT_PICTURE.has(subtitle);
    assert.ok(bgSrc || script.arc || noPicture || ['/story/avg-1', '/story/avg-10030010', '/story/avg-10030020'].includes(at), `${at}: no scene`);
    assert.ok(!lines.some((line) => /AVG_SCENE_021/.test(line.sceneSrc ?? '')), `${at}: the plain black screen is no picture`);
    assert.ok(!(bgSrc && noPicture), `${at}: its picture is there now, drop it from the list`);
    for (const { name } of script.cast) {
      // Names in Latin letters (AXE, KPW-3) are the same in every language.
      for (const shown of [name.vi ?? name.zh, name.en ?? name.zh]) assert.ok(shown && !HAN.test(shown), `${at}: speaker ${name.zh}`);
    }
    for (const line of lines) assert.ok(line.who === null || script.cast[line.who], `${at}: line without its speaker`);
  }
});

test('the reader reaches every script once, and the main story reads on from start to end', () => {
  const { chapters, characters, events, arcs, unused } = getStoryContents();
  const main = chapters.flatMap((chapter) => chapter.scripts);
  const own = characters.flatMap((group) => group.scripts);
  const spring = events.flatMap((group) => group.scripts);
  const other = arcs.flatMap((group) => group.scripts);
  assert.deepEqual([chapters.length, main.length, own.length, spring.length, other.length, unused.length], [4, 33, 50, 9, 27, 18]);
  assert.deepEqual([...main, ...own, ...spring, ...other, ...unused].map((script) => script.path).sort(), [...byPath.keys()].sort());

  for (const version of [main, spring, other]) {
    const walked = [];
    for (let at = version[0]; at; at = getScriptGroup(byPath.get(at.path)).next) {
      assert.equal(getScriptGroup(byPath.get(at.path)).previous?.path, walked.at(-1));
      walked.push(at.path);
    }
    assert.deepEqual(walked, version.map((script) => script.path));
  }
  for (const { scripts: list } of characters) assert.equal(getScriptGroup(byPath.get(list.at(-1).path)).next, null);
  // Each story of a character is read after the messages that lead to it.
  for (const chat of conversations.filter((entry) => entry.chat)) {
    assert.equal(getScriptGroup(chat).next.path, chat.chat.storyPath, chat.path);
    assert.equal(getScriptGroup(byPath.get(chat.chat.storyPath)).previous.path, chat.path);
  }
});

test('the stories of a character are read with him, titled, and the old addresses lead to them', () => {
  const own = scripts.filter((entry) => entry.script.affinity);
  const heroes = new Set(own.map((entry) => entry.script.affinity.heroId));
  assert.equal(heroes.size, 21);
  // Their stories came with the package of 2026-12-31, their messages did not.
  const withoutMessages = new Set([3008, 4009, 5009, 5010]);
  // Messages and a story from the first affinity level on. The newest game files
  // removed level 1 for some characters and moved their first story to a higher
  // level, so the first level that still has scripts is the one checked.
  for (const heroId of heroes) {
    const all = getCharacterScripts(heroId).own;
    const firstLevel = Math.min(...all.map((script) => script.level));
    const first = all.filter((script) => script.level === firstLevel);
    assert.deepEqual(first.map((script) => script.part), withoutMessages.has(heroId) ? ['story'] : ['chat', 'story'], `${heroId}: level ${firstLevel}`);
  }
  for (const entry of own) {
    assert.ok(getCharacterScripts(entry.script.affinity.heroId).own.some((script) => script.path === entry.path), entry.path);
    assert.ok(entry.heroes.some((hero) => hero.id === entry.script.affinity.heroId), `${entry.path}: the character speaks`);
    assert.doesNotMatch(`${entry.titleValue.vi}${entry.titleValue.en}`, /null|undefined/);
  }
  const redirects = read('redirects.json');
  for (const [id, heroId] of [[300701, 3007], [300702, 3007], [500601, 5006], [500602, 5006], [500603, 5006], [501101, 5011], [501102, 5011]]) {
    assert.equal(byPath.get(redirects[`/story/avg-${id}`]).script.affinity.heroId, heroId, `avg-${id}`);
  }
});

test('the other version of the opening runs from the storm to the farewell without markup', () => {
  const { arcs } = getStoryContents();
  assert.deepEqual(arcs.map((group) => [group.part, group.scripts.length]), [['1', 15], ['2', 12]]);
  assert.deepEqual(arcs[0].scripts.slice(0, 3).map((script) => [script.stageIndex, script.part]), [['1-1', 'before'], ['1-1', 'after'], ['1-2', 'before']]);
  for (const entry of scripts.filter((script) => script.script.arc)) {
    assert.ok(entry.titleValue.vi && entry.titleValue.en, `${entry.path}: no title`);
    for (const { textValue } of entry.lines) {
      for (const text of [textValue.zh, textValue.vi, textValue.en]) assert.doesNotMatch(text, /<|\{/, entry.path);
    }
  }
});

test('stages and characters link to their scripts', () => {
  for (const stage of read('stages.json')) assert.equal(getStageScripts(stage.id).length, stage.avgIds.length, `stage ${stage.id}`);
  const zero = getCharacterScripts(5001);
  assert.deepEqual(zero.own.map((script) => script.level), [1, 1, 2, 2, 3, 3]);
  assert.deepEqual(zero.own.map((script) => script.part === 'chat'), [true, false, true, false, true, false]);
  assert.ok(zero.main.length > 0);
  assert.deepEqual(getCharacterScripts(1), { own: [], main: [] });
});

test('a line without a name never shows the portrait of somebody else', () => {
  const { chapters, extraChapters } = readStoryFiles('.');
  const source = new Map([...chapters, ...extraChapters].map((chapter) => [chapter.fileName, chapter.lines]));
  for (const { fileName, line } of correctedLines) {
    assert.match(source.get(fileName)?.[line]?.label ?? '', /^[？?]+/, `${fileName} ${line}: not a hidden line any more`);
  }
  for (const { subtitle, lines, script } of scripts) {
    // Once a name stands over somebody's lines, the script does not hide it again.
    const named = new Set();
    lines.forEach(({ who }, index) => {
      if (who === null) return;
      const { hidden, player, iconSrc } = script.cast[who];
      if (!hidden) named.add(iconSrc);
      else if (iconSrc && !player) assert.ok(!named.has(iconSrc), `${subtitle} ${index}: ${iconSrc}`);
    });
  }
});

test('a line under the wrong name goes to the one who says it, with his portrait', () => {
  const { chapters, extraChapters } = readStoryFiles('.');
  const source = new Map([...chapters, ...extraChapters].map((chapter) => [chapter.fileName, chapter.lines]));
  assert.ok(renamedLines.length > 0);
  for (const { fileName, line, speaker } of renamedLines) {
    const lines = source.get(fileName);
    assert.ok(lines?.[line]?.label && !/^[？?]/.test(lines[line].label), `${fileName} ${line}: no named line any more`);
    assert.notEqual(lines[line].label, speaker, `${fileName} ${line}: the name is right now, drop the correction`);
    assert.ok(lines.some(({ label }) => label === speaker), `${fileName}: nobody is called ${speaker}`);
    const entry = scripts.find(({ subtitle }) => subtitle === fileName);
    const voice = (index) => entry.lines[index].who;
    assert.equal(voice(line), voice(lines.findIndex(({ label }) => label === speaker)), `${fileName} ${line}`);
  }
  const { lines, script } = scripts.find(({ subtitle }) => subtitle === '3001ps');
  const asks = lines.findIndex(({ text }) => text === '凶杀案？');
  assert.deepEqual([asks, asks + 1].map((index) => script.cast[lines[index].who].name.en), ['Severin', 'Yuri']);
  const says = (fileName, zh) => {
    const entry = scripts.find(({ subtitle }) => subtitle === fileName);
    return entry.script.cast[entry.lines.find(({ text }) => text.startsWith(zh)).who];
  };
  assert.equal(says('03before', '就算没摸头').player, true);
  assert.equal(says('03before', '啊？你有说什么吗').name.en, 'Opray');
  assert.equal(says('2001ps', '……你叫什么名字').player, true);
  assert.equal(says('01001007bb', '据说阿特拉斯当年').name.en, 'Serval');
});

test('the player finds the first-aid kit, and Joshua waits for it', () => {
  const chat = story.find(({ path: at }) => at === '/story/hobby-400604');
  const at = (part) => chat.cast[chat.lines.find((line) => line.text.includes(part)).who];
  assert.equal(at('居然真的在这').player, true);
  assert.equal(at('我已经等困了').name.en, 'Joshua');
});

test('in stage 0-1 the one without a name is the player, and the voice from elsewhere is nobody on screen', () => {
  const { lines, script } = scripts.find((entry) => entry.subtitle === '1001ps');
  const at = (zh) => script.cast[lines.find((line) => line.text === zh).who];
  assert.deepEqual([at('所以……你是谁？').player, at('所以……你是谁？').name.zh], [true, '？？？']);
  assert.deepEqual([at('该启航了。').player, at('该启航了。').iconSrc], [undefined, null]);
});

test('grouping lines by speaker loses none of them', () => {
  for (const entry of [...scripts, ...conversations]) {
    const blocks = scriptBlocks(entry, 'vi');
    const told = [...blocks, ...scriptBlocks(entry, 'vi', true)].flatMap((block) => block.texts ?? []);
    assert.equal(told.length, entry.lines.length, entry.path);
    blocks.forEach((block, at) => {
      const before = blocks[at - 1];
      if (before && before.type !== 'scene') assert.ok(before.type !== block.type || before.who !== block.who || before.branch !== block.branch, `${entry.path}: split run`);
    });
  }
});

test('the lines of a choice stand under the option they answer, up to where the options meet', () => {
  const line = (type, who, zh, branch) => ({ type, who, textValue: { zh, vi: zh, en: zh }, ...(branch ? { branch } : {}) });
  const entry = {
    lines: [
      line('speech', 0, 'So?'),
      line('choice', 1, 'Yes'),
      line('choice', 1, 'Sure'),
      line('speech', 0, 'Good.'),
      line('choice', 1, 'Stay', 1),
      line('choice', 1, 'Go', 2),
      line('speech', 0, 'Where to?', 2),
      { ...line('narration', null, 'Night fell.'), sceneSrc: 'night' },
      line('choice', 1, 'Tell', 1),
      line('speech', 1, 'It was me.', 1),
      line('choice', 1, 'Hide', 2),
      line('choice', 1, 'Run', 3),
      line('speech', 0, 'Well.')
    ]
  };
  assert.deepEqual(scriptBlocks(entry, 'en').map(({ type, texts, branch, of }) => [type, texts?.join('|'), branch, of]), [
    ['speech', 'So?', undefined, undefined],
    ['choice', 'Yes|Sure', undefined, undefined], // both lead to the next line: one slip
    ['speech', 'Good.', undefined, undefined],
    ['choice', 'Stay', 1, 2],
    ['choice', 'Go', 2, 2],
    ['speech', 'Where to?', 2, undefined],
    ['join', undefined, undefined, undefined], // before the scene of the line they meet at
    ['scene', undefined, undefined, undefined],
    ['narration', 'Night fell.', undefined, undefined],
    ['choice', 'Tell', 1, 3],
    ['speech', 'It was me.', 1, undefined],
    ['choice', 'Hide', 2, 3],
    ['choice', 'Run', 3, 3],
    ['join', undefined, undefined, undefined],
    ['speech', 'Well.', undefined, undefined]
  ]);
});

test('the scripts say what the files of the game say, with every option of a choice', () => {
  const lines = ['a', 'b', 'c', 'd'].map((text, index) => ({ label: null, text, type: index === 1 ? 'OP' : 'DI' }));
  const option = { label: null, text: 'B', type: 'OP' };
  const edits = { lines: [{ at: 3, remove: ['d'], add: [option, { label: '甲', text: 'D', type: 'DI' }] }], branches: { 1: [1, 1] } };
  assert.deepEqual(editLines('x', lines, edits).map(({ text, branch }) => [text, branch]), [['a', undefined], ['b', 1], ['c', 1], ['B', 2], ['D', 2]]);
  assert.throws(() => editLines('x', lines, { lines: [{ at: 0, remove: ['z'], add: [] }] }), /line 0 is "a", not "z"/);
  assert.throws(() => editLines('x', lines, { lines: [], branches: { 0: [1] } }), /line 0 is not an option/);

  const { chapters, extraChapters } = readStoryFiles('.');
  const source = new Map([...chapters, ...extraChapters].map((chapter) => [chapter.fileName, chapter.lines]));
  const { scripts: edited } = JSON.parse(fs.readFileSync('data/archive-overlay/story-edits.json', 'utf8'));
  // 47 until 2026-12-31, when the game's own files replaced ten of these scripts (story-game.json).
  assert.equal(Object.keys(edited).length, 37);
  for (const [fileName, { lines: changes, branches = {} }] of Object.entries(edited)) {
    let shift = 0;
    for (const { at, remove, add } of changes) {
      assert.deepEqual(source.get(fileName).slice(at + shift, at + shift + add.length).map(({ branch, ...line }) => line), add, `${fileName}: ${at}`);
      shift += add.length - remove.length;
    }
    for (const [first, answers] of Object.entries(branches)) {
      const at = Number(first);
      const fork = source.get(fileName).slice(at, at + answers.reduce((sum, count) => sum + count + 1, 0));
      assert.deepEqual(fork.map(({ branch }) => branch), answers.flatMap((count, option) => Array(count + 1).fill(option + 1)), `${fileName}: ${at}`);
    }
  }
  // Opray answers a pat on the head, thanks and an apology each in his own way.
  const entry = scripts.find(({ subtitle }) => subtitle === '03before');
  const blocks = scriptBlocks(entry, 'en').filter(({ branch }) => branch);
  assert.deepEqual(blocks.filter(({ type }) => type === 'choice').map(({ branch, of }) => [branch, of]), [[1, 3], [2, 3], [3, 3]]);
});

const plain = (zh) => ({ key: null, zh, vi: `vi ${zh}`, en: `en ${zh}` });
const hero = (id) => ({ id, name: plain(`hero ${id}`), iconSrc: null, path: `/characters/${id}` });

test('text messages are read from the first row to the last, each option once', () => {
  const say = (ID, Origin, Text, Next, Class = 1) => ({ ID, Fid: 10, Class, Origin, Text: [Text].flat(), Next: [Next].flat() });
  const rows = [
    say(1001, 2, 'hello', 1002),
    say(1002, 1, ['a', 'b'], [1003, 1004], 2),
    say(1003, 1, 'a', 1005),
    say(1004, 1, 'b', 1005),
    say(1005, 2, 'bye', 1006),
    say(1006, 3, 'to the shop:Go', -1, 3),
    say(1007, 2, 'good day', 1002)
  ];
  const source = {
    levels: [{ Dialogue: 10, HeroID: 7, Level: 2, Story: 'Script' }],
    pushes: [{ ID: 10, DayStartId: 1007, FromHour: 6, ToHour: 11 }],
    hero,
    localize: plain,
    playerIcon: null
  };
  const [chat] = readTextMessages({ rows, ...source });
  assert.deepEqual(
    chat.lines.map((line) => [line.type, line.who, line.text.zh, Boolean(line.aside)]),
    [
      ['speech', 0, 'hello', false],
      ['choice', 1, 'a', false],
      ['choice', 1, 'b', false],
      ['speech', 0, 'bye', false],
      ['speech', 0, 'good day', true]
    ]
  );
  assert.deepEqual([chat.level, chat.story, chat.action.zh, chat.action.vi, chat.hours], [2, 'Script', 'to the shop', 'vi to the shop', { from: 6, to: 11 }]);

  // A table that changes shape stops the build instead of losing text.
  assert.throws(() => readTextMessages({ rows: [...rows, say(1008, 2, 'lost', -1)], ...source }), /nothing leads to 1008/);
  assert.throws(() => readTextMessages({ rows: rows.map((row) => (row.ID === 1004 ? { ...row, Next: [1006] } : row)), ...source }), /different answers/);
  assert.throws(() => readTextMessages({ rows, ...source, levels: [] }), /no character sends it/);
});

test('a crew talk keeps who says what, and what the player can cut in with', () => {
  const [talk] = readCrewTalks({
    topics: [{ ID: 1, Heroes: [7, 8] }],
    lines: [{ ID: 11, TopicId: 1, HeroId: 8, Text: 'x' }, { ID: 21, TopicId: 2, HeroId: 7, Text: 'other talk' }],
    replies: [{ ID: 1, TopicId: 1, Text: 'me', Hero1: 7, Reply1: 'r1', Hero2: 8, Reply2: 'r2' }],
    hero,
    localize: plain,
    playerIcon: null
  });
  assert.deepEqual(
    talk.lines.map((line) => [line.type, line.who, line.text.zh, Boolean(line.aside)]),
    [['speech', 1, 'x', false], ['choice', 2, 'me', true], ['speech', 0, 'r1', true], ['speech', 1, 'r2', true]]
  );
  assert.equal(talk.cast[2].player, true);
});

test('every conversation is complete and translated, and its old addresses lead to it', () => {
  const redirects = read('redirects.json');
  const slugs = new Set(story.map((entry) => entry.path));
  assert.deepEqual([conversations.filter((entry) => entry.chat).length, conversations.filter((entry) => !entry.chat).length], [41, 7]);
  for (const { path: at, lines, cast } of conversations) {
    assert.ok(lines.filter((line) => !line.aside).length > 1, `${at}: too short`);
    for (const line of lines) {
      assert.ok(cast[line.who], `${at}: line without its speaker`);
      for (const shown of [line.textValue.vi, line.textValue.en]) assert.ok(shown && !HAN.test(shown), `${at}: ${line.text}`);
    }
  }
  assert.equal(new Set(conversations.map((entry) => entry.titleValue.vi)).size, conversations.length, 'two conversations share a name');
  const moved = Object.entries(redirects).filter(([from]) => from.startsWith('/story/'));
  // One for each row of the messages and the crew talks, and the seven of the stories that were numbered anew.
  assert.equal(moved.length, table('HobbyDialogue').length + 35 + 21 + 7);
  for (const [from, to] of moved) assert.ok(!slugs.has(from) && slugs.has(to), `${from} -> ${to}`);
});

test('a post says when it appears and who comments under it', () => {
  const rows = new Map(table('MomentPost').map((row) => [row.ID, row]));
  const posts = story.filter((entry) => entry.kind === 'moment');
  assert.equal(posts.length, rows.size);
  for (const { id, heroes, post } of posts) {
    const row = rows.get(id);
    assert.equal(heroes.length, 1, `${id}: author`);
    assert.ok(post.reason, `${id}: reason`);
    if (post.reason === 'level') assert.ok(post.level > 0 && post.level <= 10, `${id}: level`);
    if (post.reason === 'chapter') assert.ok(post.chapter?.vi && post.chapter?.en, `${id}: chapter`);
    if (row.Image) assert.ok(post.sceneSrc || post.item, `${id}: picture ${row.Image}`);
    assert.equal(post.comments.length, [row.CrewText1, row.CrewText2].filter(Boolean).length, `${id}: comments`);
    for (const { hero, text, replyTo } of post.comments) {
      assert.ok(hero?.name && text?.vi && text?.en, `${id}: comment`);
      if (replyTo) assert.ok(post.comments[replyTo - 1], `${id}: answered comment`);
    }
  }
});
