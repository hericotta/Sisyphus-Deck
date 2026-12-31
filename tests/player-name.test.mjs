import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { register } from 'node:module';
import { fillPlayer, navigatorName } from '../scripts/lib/placeholders.ts';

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
      yield { key: node.key, zh: node.zh, text };
    }
    stack.push(...Object.values(node));
  }
}

test('the word for the player is the one the build puts into the scripts', () => {
  const { zh, vi, en, ja, ru } = navigatorName();
  assert.deepEqual(PLAYER_WORDS, { zh, vi, en, ja, ru });
});

test('a script that gives title and name in a row shows the word once', () => {
  for (const [zh, expected] of [
    ['我是西西弗斯号领航者{Player}，这位是奥普雷。', '我是西西弗斯号领航者，这位是奥普雷。'],
    ['你好，我是西西弗斯号领航者，{player}。', '你好，我是西西弗斯号领航者。'],
    ['领航者，{Player}在哪？', '领航者，领航者在哪？'],
    ['{Player}，打起精神来！', '领航者，打起精神来！'],
    ['玩家醒了。', '领航者醒了。']
  ]) {
    assert.deepEqual(fillPlayer({ key: null, zh, vi: '{Player} ơi' }), { key: null, zh: expected, vi: 'Người Dẫn Lối ơi' });
  }
});

test('the characters call the visitor by name', () => {
  for (const [locale, text, expected] of [
    ['vi', 'Cảm ơn Người Dẫn Lối!', 'Cảm ơn Minh!'],
    ['vi', 'Ng-Người Dẫn Lối, xin chào.', 'M-Minh, xin chào.'],
    ['vi', 'Người, Người Dẫn Lối, hôm nay là, là ngày kỷ niệm.', 'M-Minh, hôm nay là, là ngày kỷ niệm.'],
    ['vi', 'Chỉ huy chẳng phải là việc của cậu sao, Người Dẫn Lối!', 'Chỉ huy chẳng phải là việc của cậu sao, Minh!'],
    ['en', 'Thank you, Navigator!', 'Thank you, Minh!'],
    ['en', 'N-Navigator... hello.', 'M-Minh... hello.'],
    ['en', 'I told the Navigator about it.', 'I told Minh about it.'],
    ['en', "I'm the Navigator, the new Navigator.", "I'm Minh, the new Navigator."],
    ['en', 'I, the Navigator, hereby swear', 'I, Minh, hereby swear'],
    ['en', "As long as the Navigator's going to be safe, I'm happy.", "As long as Minh's going to be safe, I'm happy."],
    ['zh', '领航者，早上好。', 'Minh，早上好。'],
    ['ja', 'ありがとう、ナビゲーター！', 'ありがとう、Minh！'],
    ['ja', 'ナビゲーターさんに報告します。', 'Minhさんに報告します。'],
    ['ja', 'ナ、ナビゲーター様……', 'M、Minh様……'],
    ['ja', '戦闘の指揮はナビゲーターの仕事だろ！', '戦闘の指揮はMinhの仕事だろ！'],
    ['ja', 'ナビゲーターの試験結果を拝見しました。', 'Minhの試験結果を拝見しました。'],
    ['ru', 'Спасибо, Навигатор!', 'Спасибо, Minh!'],
    ['ru', 'Н-Навигатор, сегодня годовщина.', 'M-Minh, сегодня годовщина.'],
    ['ru', 'Больше всех мне нравится Навигатор!', 'Больше всех мне нравится Minh!'],
    ['ru', 'Навигатор на связи, говорите.', 'Minh на связи, говорите.'],
    ['ru', 'Я Навигатор, новый Навигатор.', 'Я Minh, новый Навигатор.']
  ]) {
    assert.equal(withPlayerName(text, locale, 'Minh'), expected);
  }
  assert.equal(withPlayerName('Navigator, Navigator!', 'en', '$& $1'), '$& $1, $& $1!', 'a name is no replacement pattern');
});

test('the office keeps its title', () => {
  for (const [locale, text] of [
    ['vi', 'Tóm lại, đây là tàu Sisyphus, tôi là Người Dẫn Lối, còn cái tên đáng ghét này là Opray.'],
    ['zh', '总之，这里是西西弗斯号，我是领航者，这个讨厌鬼是船上的联络员奥普雷。'],
    ['zh', '顺利回归领航者任务主线。'],
    ['ja', 'いくらナビゲーター様でも、これ以上からかわないでください。'],
    ['vi', 'Cậu sẽ trở thành Người Dẫn Lối của con tàu này.'],
    ['vi', 'Người Dẫn Lối tiền nhiệm đã để lại lời nhắn.'],
    ['vi', 'Sổ Tay Người Dẫn Lối'],
    ['vi', 'Người Dẫn Lối… là gì?'],
    ['vi', 'Công việc của Người Dẫn Lối có ý nghĩa rất lớn với cậu.'],
    ['vi', 'Cậu mạo danh Người Dẫn Lối là có ý đồ gì?'],
    ['en', 'You will become the Navigator of this ship.'],
    ['en', 'The previous Navigator left a message.'],
    ['en', "Navigator's Handbook"],
    ['en', 'Navigator… what is that?'],
    ['en', "The Navigator's work means so much to you."],
    ['en', 'Impersonating the Navigator - for what?'],
    ['en', 'It was the last Navigator… What a shame.'],
    ['en', 'Being the Navigator means the world to you.'],
    ['en', "The Navigator… You're… the Navigator? Who… are you?"],
    ['zh', '上一任领航者留下了口信。'],
    ['zh', '最重要的是……领航者的工作对你来说意义重大。'],
    ['zh', '你冒充领航者，有何居心？'],
    ['zh', '领航者手册'],
    ['ja', '君はこの船のナビゲーターになる。'],
    ['ja', '前任のナビゲーターが伝言を残した。'],
    ['ja', '先代のナビゲーターですか？もちろん……'],
    ['ja', '君は就任したばかりのナビゲーターだし。'],
    ['ja', '俺は通信士だぞ、ナビゲーターじゃない！'],
    ['ja', 'ナビゲーター・ハンドブック'],
    ['ru', 'Здравствуйте, я Навигатор «Сизифа».'],
    ['ru', 'Ты станешь Навигатором этого корабля.'],
    ['ru', 'Скандал… Прошлый Навигатор…'],
    ['ru', 'Навигатор… Что это такое?'],
    ['ru', 'Навигатор… Я… Навигатор? Кто я… такой… …кто?'],
    ['ru', 'Я связист, а не Навигатор!'],
    ['ru', 'Это же будущий «Навигатор» «Сизифа»!'],
    ['ru', 'Руководство Навигатора']
  ]) {
    assert.equal(withPlayerName(text, locale, 'Minh'), text);
  }
});

test('where the Chinese speaks of the office only, no translation puts the name', () => {
  for (const locale of ['vi', 'en', 'ja', 'ru']) {
    let compared = 0;
    for (const { key, zh, text } of texts(locale)) {
      const original = zh ? playerMentions(zh, 'zh') : [];
      if (!original.length || original.some((mention) => !mention.office)) continue;
      compared += 1;
      const shown = personalize({ key, text }, locale, { name: 'Mo', avatar: null, avatarSrc: null });
      assert.equal(shown.text, text, `the name stands for the office: ${zh.slice(0, 60)}`);
    }
    assert.ok(compared > 50, `${locale}: ${compared} texts compared`);
  }
});

test('in the real texts the name and the office stay apart, the same way in every language', () => {
  const offices = {};
  for (const locale of ['zh', 'vi', 'en', 'ja', 'ru']) {
    let names = 0;
    let office = 0;
    // "Navigators" are the people who have held the office, never the visitor; a declined Russian
    // "Навигатора" cannot be replaced by a name.
    const word = new RegExp(`${PLAYER_WORDS[locale]}(?!s\\b|\\p{Script=Cyrillic})`, 'gu');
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

test('stage 0-1 and the rules of the board games keep the title for every visitor', () => {
  const player = readPlayer('999999.Mo');
  const stage = read('stages.json').find((entry) => entry.name?.key === 'StageName.1001');
  const script = read('story.json').find((entry) => entry.subtitle === '1001ps');
  assert.equal(stage.stageIndex, '0-1');
  for (const locale of ['zh', 'vi', 'en', 'ja', 'ru']) {
    const page = { stage: { name: stage.name, description: stage.description }, title: script.titleValue, place: script.script.stage };
    // Until 2026-12-31 the stage was called "Navigator"; a stage of that name is no mention of the player.
    const named = { key: stage.name.key, [locale]: PLAYER_WORDS[locale] };
    assert.equal(personalize({ named }, locale, player).named[locale], PLAYER_WORDS[locale]);
    const personal = personalize(page, locale, player);
    for (const name of [personal.stage.name, personal.title, personal.place.name]) assert.equal(name[locale], stage.name[locale]);
    assert.equal(personal.stage.description[locale], stage.description[locale], '"the Navigator who … is that you?" asks about the title');
  }
  const { expedition, sdeck } = read('systems.json');
  const rules = [...Object.values(expedition), ...sdeck.modes].filter((node) => /^UI\.(?:TDGame|SDeck)\./.test(node?.key ?? node?.rules?.[0]?.key));
  assert.ok(rules.length > 2);
  for (const rule of rules) assert.equal(personalize(rule, 'vi', player), rule);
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
