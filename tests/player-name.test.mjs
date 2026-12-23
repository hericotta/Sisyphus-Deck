import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { register } from 'node:module';
import { navigatorName } from '../scripts/lib/placeholders.mjs';

register('./ts-extension-hook.mjs', import.meta.url);

const { PLAYER_WORDS, playerMentions, withPlayerName } = await import('../src/lib/player-name.ts');
const { cleanName, formatPlayer, NAME_LIMIT, parsePlayer } = await import('../src/lib/player.ts');
const { personalize, playerAvatars, readPlayer } = await import('../src/lib/server/player.ts');

const read = (name) => JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'normalized', name), 'utf8'));

/** Every text of the site that has the word, in one language. */
function* texts(locale) {
  const seen = new Set();
  const stack = ['story.json', 'characters.json', 'systems.json', 'items.json', 'tidemarks.json', 'stages.json', 'equipment.json'].map(read);
  while (stack.length) {
    const node = stack.pop();
    if (!node || typeof node !== 'object') continue;
    const text = node.translations?.[locale] ?? node[locale];
    if (typeof text === 'string' && text.includes(PLAYER_WORDS[locale]) && !seen.has(text)) {
      seen.add(text);
      yield { zh: node.zh, text };
    }
    stack.push(...Object.values(node));
  }
}

test('the word for the player is the one the build puts into the scripts', () => {
  const { zh, vi, en, ja } = navigatorName();
  assert.deepEqual(PLAYER_WORDS, { zh, vi, en, ja });
});

test('the characters call the visitor by name', () => {
  for (const [locale, text, expected] of [
    ['vi', 'Cảm ơn Người Dẫn Lối!', 'Cảm ơn Minh!'],
    ['vi', 'Ng-Người Dẫn Lối, xin chào.', 'M-Minh, xin chào.'],
    ['en', 'Thank you, Navigator!', 'Thank you, Minh!'],
    ['en', 'N-Navigator... hello.', 'M-Minh... hello.'],
    ['en', 'I told the Navigator about it.', 'I told Minh about it.'],
    ['zh', '领航者，早上好。', 'Minh，早上好。'],
    ['ja', 'ありがとう、ナビゲーター！', 'ありがとう、Minh！'],
    ['ja', 'ナビゲーターさんに報告します。', 'Minhさんに報告します。'],
    ['ja', 'ナ、ナビゲーター様……', 'M、Minh様……']
  ]) {
    assert.equal(withPlayerName(text, locale, 'Minh'), expected);
  }
  assert.equal(withPlayerName('Navigator, Navigator!', 'en', '$& $1'), '$& $1, $& $1!', 'a name is no replacement pattern');
});

test('the office keeps its title', () => {
  for (const [locale, text] of [
    ['vi', 'Cậu sẽ trở thành Người Dẫn Lối của con tàu này.'],
    ['vi', 'Người Dẫn Lối tiền nhiệm đã để lại lời nhắn.'],
    ['vi', 'Sổ Tay Người Dẫn Lối'],
    ['en', 'You will become the Navigator of this ship.'],
    ['en', 'The previous Navigator left a message.'],
    ['en', "Navigator's Handbook"],
    ['zh', '上一任领航者留下了口信。'],
    ['zh', '领航者手册'],
    ['ja', '君はこの船のナビゲーターになる。'],
    ['ja', '前任のナビゲーターが伝言を残した。'],
    ['ja', 'ナビゲーター・ハンドブック']
  ]) {
    assert.equal(withPlayerName(text, locale, 'Minh'), text);
  }
});

test('in the real texts the name and the office stay apart, the same way in every language', () => {
  const offices = {};
  for (const locale of ['zh', 'vi', 'en', 'ja']) {
    let names = 0;
    let office = 0;
    // "Navigators" are the people who have held the office, never the visitor.
    const word = new RegExp(`${PLAYER_WORDS[locale]}(?!s\\b)`, 'g');
    const count = (text) => text.match(word)?.length ?? 0;
    for (const { text } of texts(locale)) {
      const found = playerMentions(text, locale);
      assert.ok(found.length >= count(text), `the word is overlooked in: ${text.slice(0, 80)}`);
      for (const mention of found) mention.office ? (office += 1) : (names += 1);
      const named = withPlayerName(text, locale, 'Mo');
      assert.ok(count(named) <= found.filter((mention) => mention.office).length, `a name is left out: ${named.slice(0, 80)}`);
    }
    offices[locale] = office / (names + office);
    assert.ok(names > 300, `${locale}: ${names} names`);
  }
  // Rules that catch too much or too little in one language show up as a different share there.
  assert.ok(Math.max(...Object.values(offices)) - Math.min(...Object.values(offices)) < 0.05, JSON.stringify(offices));
});

test('a profile survives its cookie, and a broken cookie is no profile', () => {
  for (const player of [{ name: 'Minh', avatar: 3 }, { name: 'Lê Thị "Ánh".5', avatar: null }, { name: '', avatar: 1 }]) {
    assert.deepEqual(parsePlayer(formatPlayer(player)), player);
  }
  for (const text of [undefined, null, '', '.', 'Minh', 'x.Minh', '1234567890.Minh']) assert.equal(parsePlayer(text), null, String(text));
  assert.equal(cleanName('  a\u202e\u200b\n b\u0007 '), 'a b');
  assert.equal(cleanName('\u3164\u200d '), '');
  assert.equal([...cleanName('🐈'.repeat(50))].length, NAME_LIMIT, 'counted in characters, never cut inside one');
  assert.equal(readPlayer('999999.'), null, 'an avatar the game does not have, and no name');
  assert.deepEqual(readPlayer('999999.Mo'), { name: 'Mo', avatar: null, avatarSrc: null });
});

test('stage 0-1 is called "Navigator" for every visitor, wherever its name stands', () => {
  const player = readPlayer('999999.Mo');
  const stage = read('stages.json').find((entry) => entry.name?.key === 'StageName.1001');
  const script = read('story.json').find((entry) => entry.subtitle === '1001ps');
  assert.equal(stage.stageIndex, '0-1');
  for (const locale of ['zh', 'vi', 'en', 'ja']) {
    const page = { stage: { name: stage.name, description: stage.description }, title: script.titleValue, place: script.script.stage };
    const personal = personalize(page, locale, player);
    for (const name of [personal.stage.name, personal.title, personal.place.name]) assert.equal(name[locale], PLAYER_WORDS[locale]);
    assert.match(personal.stage.description[locale], /Mo/, 'its description speaks to the visitor');
  }
});

test('page data gets the name in its texts and the avatar on the lines of the player only', () => {
  const [avatar] = playerAvatars();
  const player = readPlayer(`${avatar.id}.Mo`);
  assert.match(player.avatarSrc, /^https:\/\//);
  const untouched = { name: 'Zero', iconSrc: 'https://x/Navigator.webp', path: '/story/Navigator' };
  const page = { cast: [untouched, { name: 'Navigator', iconSrc: null, player: true }], count: 2 };
  const personal = personalize(page, 'en', player);
  assert.deepEqual(personal.cast[1], { name: 'Mo', iconSrc: player.avatarSrc, player: true });
  assert.equal(personal.cast[0], untouched, 'what does not change is not copied');
  assert.equal(page.cast[1].name, 'Navigator', 'the shared data stays as it is');
});
