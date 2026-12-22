import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { register } from 'node:module';
import { storyScriptReader } from '../scripts/lib/story-scripts.mjs';

register('./ts-extension-hook.mjs', import.meta.url);

const { getCharacterScripts, getScriptGroup, getStageScripts, getStoryContents, scriptBlocks } = await import(
  '../src/lib/server/story.ts'
);

const read = (name) => JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'normalized', name), 'utf8'));
const scripts = read('story.json').filter((entry) => entry.script);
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
      ]
    },
    characters: [hero],
    stages: [{ id: 1002, path: '/stages/1002', stageIndex: '1-2', name: text('stage'), chapter: { id: 7 }, avgIds: ['1002bb'] }],
    affinityRows: [{ Story: 'JiaHobbyLevel1', HeroID: 1, Level: 1 }],
    localize: text,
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
  assert.equal(bgSrc, 'scenes/Deck');
  assert.deepEqual(heroes, [{ id: 1 }]);
  assert.equal(script.bgmSrc, 'bgm/Theme');
  assert.equal(script.part, 'before');
  assert.deepEqual([script.stage.id, script.stage.index, script.stage.chapterId, script.affinity], [1002, '1-2', 7, null]);

  assert.deepEqual(readScript('JiaHobbyLevel1').script.affinity, { heroId: 1, level: 1 });
  assert.deepEqual(readScript('JiaHobbyLevel1').lines, [], 'a script without an overlay has no lines');
});

test('every script has lines, translated speakers and a scene', () => {
  assert.equal(scripts.length, 83);
  for (const { path: at, lines, script, bgSrc } of scripts) {
    assert.ok(lines.length, `${at}: no lines`);
    assert.ok(bgSrc, `${at}: no scene`);
    for (const { name } of script.cast) {
      // Names in Latin letters (AXE, KPW-3) are the same in every language.
      for (const shown of [name.vi ?? name.zh, name.en ?? name.zh]) assert.ok(shown && !HAN.test(shown), `${at}: speaker ${name.zh}`);
    }
    for (const line of lines) assert.ok(line.who === null || script.cast[line.who], `${at}: line without its speaker`);
  }
});

test('the reader reaches every script once, and the main story reads on from start to end', () => {
  const { chapters, characters, unused } = getStoryContents();
  const main = chapters.flatMap((chapter) => chapter.scripts);
  const own = characters.flatMap((group) => group.scripts);
  assert.deepEqual([chapters.length, main.length, own.length, unused.length], [4, 33, 34, 16]);
  assert.deepEqual([...main, ...own, ...unused].map((script) => script.path).sort(), [...byPath.keys()].sort());

  const walked = [];
  for (let at = main[0]; at; at = getScriptGroup(byPath.get(at.path)).next) {
    assert.equal(getScriptGroup(byPath.get(at.path)).previous?.path, walked.at(-1));
    walked.push(at.path);
  }
  assert.deepEqual(walked, main.map((script) => script.path));
  for (const { scripts: list } of characters) assert.equal(getScriptGroup(byPath.get(list.at(-1).path)).next, null);
});

test('stages and characters link to their scripts', () => {
  for (const stage of read('stages.json')) assert.equal(getStageScripts(stage.id).length, stage.avgIds.length, `stage ${stage.id}`);
  const zero = getCharacterScripts(5001);
  assert.deepEqual(zero.own.map((script) => script.level), [1, 2, 3]);
  assert.ok(zero.main.length > 0);
  assert.deepEqual(getCharacterScripts(1), { own: [], main: [] });
});

test('grouping lines by speaker loses none of them', () => {
  for (const entry of scripts) {
    const blocks = scriptBlocks(entry, 'vi');
    assert.equal(blocks.flatMap((block) => block.texts ?? []).length, entry.lines.length, entry.path);
    blocks.forEach((block, at) => {
      const before = blocks[at - 1];
      if (before && before.type !== 'scene') assert.ok(before.type !== block.type || before.who !== block.who, `${entry.path}: split run`);
    });
  }
});
