import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { register } from 'node:module';
import path from 'node:path';
import { averageReturn, profitChance, scratch } from '../src/lib/scratch.ts';
import { table } from './support/tables.mjs';

register('./ts-extension-hook.mjs', import.meta.url);
const { display } = await import('../src/lib/format.ts');

const systems = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'normalized', 'systems.json'), 'utf8'));
const texts = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'source', 'StringCn_zh-Hans.textmap.json'), 'utf8'));
const hasText = (value) => Boolean(value && (value.zh || value.vi || value.en));

test('tower-defense expedition is built from UI.TDGame strings with vi/en for what the page shows', () => {
  const ex = systems.expedition;
  assert.ok(hasText(ex.name));
  // ActRules: "the main route has 8 stages".
  assert.equal(ex.stages.length, 8);
  assert.match(ex.rules.zh, /主线共 8 关/);
  assert.equal(ex.challenges.length, 3);
  for (const challenge of ex.challenges) assert.equal(challenge.boss.phases.length, 4);
  for (const challenge of ex.challenges) assert.ok(hasText(challenge.boss.quip) && hasText(challenge.boss.mechanic));
  assert.equal(ex.crew.length, 10);
  assert.equal(ex.mapEvents.length, 5);
  // What an event costs is only in the client code: the texts name no price rather than a slot.
  assert.doesNotMatch(JSON.stringify(ex.mapEvents), /\{\d\}/);
  for (const member of ex.crew) assert.match(member.path, /^\/characters\/\d+$/);
  // 2026-12-28 data refresh: the newest export adds 13 breakthroughs (74 → 87); 2026-12-31: the speed bump.
  assert.equal(ex.breakthroughs.items.length, 88);
  const shown = [ex.name, ex.rules, ...ex.stages.flatMap((s) => [s.name, s.intro]), ...ex.breakthroughs.items.flatMap((i) => [i.name, i.description]), ...ex.crew.map((c) => c.description), ...ex.enemies.flatMap((e) => [e.name, e.quip ?? e.name]), ...ex.mapEvents.flatMap((e) => [e.name, e.description])];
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
    assert.ok(hasText(dungeon.name) && hasText(dungeon.subtitle), `${dungeon.id} has no name`);
    assert.equal(dungeon.locked, dungeon.unlockLevel === null, `${dungeon.id}: closed, or open from a player level`);
    for (const stage of dungeon.stages) assert.equal(stage.path, `/stages/${stage.id}`);
  }
});

test("Laimont's Kitchen and Piece's block event pages are built from UI strings with vi/en", () => {
  const lk = systems.lemonKitchen;
  assert.ok(hasText(lk.name));
  assert.equal(lk.stations.length, 5);
  assert.equal(lk.menu.length, 4);
  assert.ok(lk.goods.length >= 20);
  assert.ok(lk.heroGuests.length >= 15);
  for (const guest of lk.heroGuests) assert.match(guest.path, /^\/characters\/\d+$/);
  assert.equal(lk.story.intro.length, 7);
  const block = systems.blockGame;
  assert.ok(hasText(block.name));
  assert.equal(block.props.length, 3);
  const shown = [lk.name, lk.intro, ...lk.menu.flatMap((c) => c.groups.flatMap((g) => g.items.map((i) => i.name))), ...lk.goods.map((g) => g.name), ...lk.story.intro, block.name, block.rules];
  for (const value of shown) {
    assert.ok(value.vi && value.en, `${value.key} lacks vi/en`);
    assert.doesNotMatch(value.vi + value.en, /[一-鿿]/, `${value.key} has untranslated Chinese`);
  }
});

test('the mini-games page tells the rules, odds and prizes the text map holds, in every language', () => {
  const { hunt, claw, spring } = systems.miniGames;
  assert.deepEqual(hunt.hunters.map((hero) => hero.id), [5007, 5002]);
  assert.deepEqual([hunt.sides.length, hunt.maps.length, hunt.ways.length], [2, 3, 4]);
  // One entry a name, however many keys the text map has for it.
  assert.equal(new Set(hunt.furniture.map((item) => item.zh)).size, hunt.furniture.length);
  assert.match(claw.rules[0].en, /30% chance/);
  // Who likes a prize is told by its description.
  for (const { id, owner, description, line, label } of claw.prizes) {
    assert.equal(Boolean(owner), id < 6100, `prize ${id}`);
    assert.equal(Boolean(line), Boolean(owner), `prize ${id}`);
    assert.equal(Boolean(label), !owner, `prize ${id}`);
    // The game calls RTW-5 急救5号 here and 医疗5号 as a hero.
    if (owner) assert.ok(description.zh.includes(owner.name.zh.replace('医疗', '急救')), `prize ${id} belongs to ${owner.name.zh}`);
  }
  assert.deepEqual(spring.guard.stages.map((stage) => stage.no), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.equal(spring.guard.items.length, 6);
  const shown = [];
  (function walk(value) {
    if (Array.isArray(value)) value.forEach(walk);
    else if (value?.zh) shown.push(value);
    else if (value && typeof value === 'object') Object.values(value).forEach(walk);
  })(systems.miniGames);
  assert.ok(shown.length > 200, `${shown.length} texts`);
  for (const value of shown) {
    for (const language of ['vi', 'en', 'ja', 'ru']) assert.ok(value[language], `${value.key ?? value.zh} lacks ${language}`);
    assert.doesNotMatch(value.zh, /\{\d\}/, `${value.key} has an open slot`);
    assert.doesNotMatch(value.vi + value.en + value.ru, /[一-鿿]/, `${value.key} has untranslated Chinese`);
  }
});

test('the Abyss tells the rules, courses, supplies and upgrades of its newest version', () => {
  const { routes, upgrades } = systems.abyss;
  const [permanent, seasonal] = ['permanent', 'seasonal'].map((kind) => routes.find((route) => route.kind === kind));
  // Four of each are the rules of the battle, the same for both routes.
  assert.deepEqual([permanent.rules.length, seasonal.rules.length], [8, 11]);
  assert.deepEqual(permanent.rules.slice(-4).map((rule) => rule.text.key), seasonal.rules.slice(-4).map((rule) => rule.text.key));
  // "01 关卡挑战\n全塔共 12 关…": the first line is the title, in every language.
  for (const rule of [...permanent.rules, ...seasonal.rules]) {
    for (const language of ['zh', 'vi', 'en', 'ja', 'ru']) {
      const [title, told] = [rule.title, rule.text].map((part) => display(part, language).text);
      assert.ok(title.length < 45 && !/^\d\d |\n/.test(title), `${language}: ${title}`);
      assert.ok(told && !told.startsWith('0'), `${language}: ${told}`);
    }
  }
  // The tower the rules talk about is the one the route shows.
  assert.match(permanent.rules[0].text.zh, new RegExp(`共 ${permanent.tower.stages.length} 关`));
  assert.match(seasonal.rules[0].text.zh, /500 枚灯塔徽/);
  // AbyssTowerDetail.1002 told the numbers of the version before, and is gone since 2026-12-31.
  assert.equal(seasonal.detail, null);
  assert.equal(permanent.courses.length + permanent.supplies.length, 0);
  assert.equal(seasonal.courses.length, 11);
  assert.deepEqual(seasonal.supplies.map((group) => group.options.length), [2, 3, 6]);
  assert.equal(upgrades.length, 103);
  assert.equal(new Set(upgrades.map((upgrade) => upgrade.name.zh)).size, upgrades.length);
  const shown = [...permanent.rules, ...seasonal.rules].flatMap((rule) => [rule.title, rule.text])
    .concat(seasonal.courses, seasonal.supplies.flatMap((group) => [group.name, ...group.options.flatMap((option) => [option.name, option.effect])]), upgrades.flatMap((upgrade) => [upgrade.name, upgrade.effect]));
  for (const value of shown) {
    for (const locale of ['vi', 'en', 'ja', 'ru']) assert.ok(value[locale], `${value.key} lacks ${locale}`);
    assert.doesNotMatch(value.zh + value.vi + value.en + value.ru, /<\/?(?:color|size)|\{\d\}/, `${value.key} has a tag or an empty slot`);
  }
});

test('whole-game resource totals add only fixed one-time rewards', () => {
  const totals = systems.resourceTotals;
  assert.deepEqual(totals.targets.map((t) => t.id), ['crystal', 'keyStandard', 'keyLimited']);
  const sum = {};
  for (const category of totals.categories) for (const item of category.items) for (const [k, v] of Object.entries(item.amounts)) sum[k] = (sum[k] ?? 0) + v;
  assert.ok(sum.crystal > 0 && sum.keyStandard > 0);
  assert.equal(totals.crystalPerKey, 150);
  // Make-up check-in costs (LoginReward.DeductList) must never count as income.
  assert.ok(!totals.categories.some((category) => category.id === 'monthlyLogin'));
  for (const entry of totals.recurring) assert.ok(['day', 'week', 'month'].includes(entry.period));
  const itemsOf = (id) => totals.categories.find((category) => category.id === id).items;
  for (const item of itemsOf('achievements')) assert.ok(item.name?.vi && item.name?.en, `${item.id} has no name`);
  // A row never shows its own name twice; the levels of a dungeon are told apart instead.
  for (const item of totals.categories.flatMap((category) => category.items)) assert.ok(!item.sub || item.sub.zh !== item.name?.zh, `${item.id} repeats its name`);
  for (const item of itemsOf('resDungeons').filter((entry) => !entry.sub)) assert.ok(item.level > 0, `${item.id} has no level`);
});

test('the sign-in calendars have every day, and making up a missed one costs more by the same step', () => {
  const { novice, monthly } = systems.checkIn;
  assert.deepEqual([novice.length, monthly.length], [7, 31]);
  assert.deepEqual(monthly.filter((entry) => entry.extra.length).map((entry) => entry.day), [7, 15, 22, 29]);
  for (const entry of [...novice, ...monthly]) for (const reward of entry.rewards) assert.ok(reward.path && reward.name?.vi, `day ${entry.day} gives something unnamed`);
  // The text over the calendar gives the first price, the step and the last price.
  const step = monthly[1].makeUp.num - monthly[0].makeUp.num;
  monthly.forEach((entry, index) => assert.equal(entry.makeUp.num, monthly[0].makeUp.num + index * step));
  assert.equal(new Set(monthly.map((entry) => entry.makeUp.path)).size, 1);
});

test('two banners of the second test fix the first pull', () => {
  const fixed = systems.gacha.filter((banner) => banner.firstFixed).map((banner) => [banner.id, banner.firstFixed.path]);
  assert.deepEqual(fixed, [[2, '/characters/4003'], [12, '/characters/4004']]);
});

test('top-up page lists the nine recharge tiers, the cards, packs and events of the text', () => {
  const topUp = systems.topUp;
  assert.equal(topUp.packs.length, 9);
  assert.deepEqual(topUp.packs.map((p) => p.priceCny), [6, 18, 30, 68, 98, 128, 198, 328, 648]);
  for (const pack of topUp.packs) assert.equal(pack.firstBonus, pack.base);
  assert.deepEqual(topUp.coreToCrystal, { cost: 1, gain: 1 });
  // The shop sells a key for 150; a pull paid in crystal costs 160 and 120.
  assert.equal(topUp.crystalPerKey, 150);
  assert.deepEqual(topUp.crystalPerPull, { character: 160, tidemark: 120 });
  assert.equal(topUp.monthCard.name.zh, '远航保修授凭');
  assert.equal(topUp.monthCard.rules.zh.split('\n').length, 8);
  assert.equal(topUp.pass.name.zh, '航行手记');
  assert.deepEqual(topUp.pass.tiers.map((tier) => tier.path), ['/items/390203', '/items/390204']);
  // Everything a pack says it holds is an item or a character of the site.
  assert.equal(topUp.giftPacks.length, 18);
  assert.equal(topUp.firstGift.days.length, 3);
  for (const pack of [...topUp.firstGift.days, ...topUp.giftPacks]) {
    assert.equal(pack.path, `/items/${pack.id}`);
    const text = texts[`BoxDes.${pack.id}`];
    assert.equal(pack.contents.length, text.split('+').length, `pack ${pack.id} misses something`);
    for (const reward of pack.contents) {
      assert.ok(reward.path, `${reward.name.zh} of pack ${pack.id} has no page`);
      assert.ok(text.includes(reward.num ? `${reward.name.zh}×${reward.num}` : `${reward.name.zh}+`), `${reward.name.zh} of pack ${pack.id}`);
    }
  }
  assert.equal(topUp.firstGift.days[0].contents[0].path, '/characters/5012');
  // The colours and sizes of the game's rules are not text.
  assert.doesNotMatch(JSON.stringify(topUp), /<\/?(?:color|size)/);
});

test('banners the game only describes are read from their rules', () => {
  const [first, ...banners] = systems.textBanners;
  assert.deepEqual([first, ...banners].map((banner) => banner.id), [20, 21, 22, 23, 24, 25]);
  assert.ok(!systems.gacha.some((banner) => systems.textBanners.some((other) => other.id === banner.id)), 'a banner of the table is not repeated');
  // The first one is pulled by tens only, 50 times, and then gives a 5★ of choice. Its texts have no list
  // of what it holds and no 70th pull, and neither is taken from the standard banner.
  assert.deepEqual([first.kind, first.tenCost, first.lasts, first.freePick.after, first.base5, first.rate4], ['beginner', 7, 50, 50, 0.024, 0.185]);
  assert.deepEqual([first.pity5, first.total5, first.costCrystal, first.costItem.num, first.costItem.path], [null, null, null, 7, '/items/250001']);
  assert.ok(Object.values(first.pools).every((pool) => pool.length === 0));
  // The standard one gives a choice of the same eight after 300.
  assert.deepEqual(banners.map((banner) => banner.freePick?.after ?? null), [300, null, null, null, null]);
  for (const { freePick } of [first, banners[0]]) {
    assert.deepEqual(freePick.members.map((member) => member.path), [5003, 5002, 5001, 5005, 5007, 5004, 5006, 5010].map((id) => `/characters/${id}`));
  }
  for (const banner of banners) {
    assert.deepEqual([banner.pity5, banner.base5, banner.softStart, banner.step, banner.total5], [70, 0.024, 61, 0.03, 0.03]);
    assert.equal(banner.costCrystal.num, 160);
    // No name of a list is lost: "角色：零/利齿/…；汐痕：…".
    for (const rare of [5, 4, 3]) {
      // The text map has another title for Coviello's Tidemark (scripts/lib/texts.ts).
      const text = texts[`Gacha.Gacha${rare}StarHeroDes${banner.id}`].replace(/（[^）]*）/g, '').replace('惊魂玩具屋', '迷声夜袭');
      const names = text.split('；').flatMap((part) => part.replace(/^(?:【[^】]*】|[^：]*：)/, '').split('/'));
      assert.deepEqual(banner.pools[rare].map((member) => member.name.zh), names, `${banner.id}, ${rare}★`);
    }
  }
  const up = (banner, rare) => banner.pools[rare].filter((member) => member.up).map((member) => member.path);
  assert.deepEqual(banners.map((banner) => up(banner, 5)), [[], ['/characters/5009'], ['/tidemarks/500901'], ['/characters/5011'], ['/tidemarks/501101']]);
  assert.deepEqual(banners.map((banner) => up(banner, 4).length), [0, 1, 3, 1, 3]);
  assert.deepEqual(banners.map((banner) => banner.upRate), [null, 0.5, 1, 0.5, 1]);
  // Only the standard one states its 4★ chance itself. For the others it comes from the odds
  // texts of the new banners, whose way to a 5★ is the one of these banners.
  assert.deepEqual(banners.map((banner) => /4★基础概率/.test(texts[`Gacha.GachaDescription${banner.id}`])), [true, false, false, false, false]);
  for (const banner of banners) {
    assert.deepEqual([banner.rate4, banner.pity4], [0.185, 10]);
    for (const rare of [5, 4, 3]) assert.equal(banner.rates[rare].key, `Gacha.Gacha${rare}StarV3OddDes`);
  }
  assert.deepEqual(banners.map((banner) => banner.pityGroup), [null, 22, 23, 22, 23]);
  assert.deepEqual(banners.map((banner) => banner.sharedWith?.zh ?? null), [null, '幸福的滋味', '甜心喵喵', '桃源之外', '幕上春开']);
});

test('the limited kinds of banner have the rules of the texts, and no banner', () => {
  const { kinds, name, text, leftover, keptPity } = systems.limitedBanners;
  assert.deepEqual(kinds.map((kind) => kind.zh), ['限定角色', '限定汐痕']);
  for (const value of [...kinds, name, text]) for (const locale of ['vi', 'en', 'ja', 'ru']) assert.ok(value[locale], `${value.zh} lacks ${locale}`);
  // "1 点 = 5 深海化石（250003）", "70 抽保底计数已完整继承".
  assert.deepEqual([leftover.points, leftover.reward.num, leftover.reward.path, keptPity], [1, 5, '/items/250003', 70]);
  // Until 2026-12-30 the rules of every banner said it has none; since then they do not name them at all.
  for (const banner of systems.textBanners) assert.doesNotMatch(banner.description.zh, /共用井/, `${banner.id} has exchange points`);
});

test('the first banner of the second test gives a 5★ of choice after 50 pulls', () => {
  const [first, ...others] = systems.gacha;
  assert.deepEqual([first.id, first.freePick.after, first.discountedTens], [2, 50, 5]);
  assert.deepEqual(first.freePick.members.map((member) => member.path), [5001, 5002, 5003, 5005, 5007].map((id) => `/characters/${id}`));
  assert.ok(others.every((banner) => !banner.freePick && !banner.discountedTens));
});

test('gacha odds curves reproduce the in-game consolidated 5★ rates', () => {
  const byId = Object.fromEntries(systems.gachaOdds.map((curve) => [curve.id, curve]));
  assert.equal(byId.character.hard, 70);
  assert.equal(byId.character.softStart, 51);
  assert.equal(byId.character.rate.toFixed(4), '0.0214');
  assert.equal(byId.tidemark.hard, 50);
  assert.equal(byId.tidemark.rate.toFixed(4), '0.0315');
  // The new banners state their curve in words, and "综合3.00%" with it.
  assert.equal(byId.new.hard, 70);
  assert.equal(byId.new.rate.toFixed(4), '0.0300');
  assert.equal(byId.new.banners.length, 5);
  for (const curve of systems.gachaOdds) assert.equal(curve.pulls.at(-1).cumulative, 1);
});

test('shops list slotted items with costs and refresh cycles', () => {
  const byId = Object.fromEntries(systems.shops.map((shop) => [shop.id, shop]));
  assert.ok(!byId[2] && !byId[12] && !byId[13], 'guild and hidden mini-game shops are left out');
  assert.equal(byId[4].cycle, 'week');
  assert.equal(byId[14].cycle, 'month');
  assert.ok(byId[3].items.length > 20);
  for (const shop of systems.shops) for (const item of shop.items) assert.ok(item.cost && item.cost.num > 0, `shop ${shop.id} item ${item.id} has no cost`);
  // The outfit shop shows the avatar of each outfit and leads to the outfits of its character.
  for (const { reward } of byId[7].items) {
    assert.match(reward.iconSrc, /\/roles\/Role_List2_\w+Sub1_1\.webp$/, `outfit ${reward.id} has no picture`);
    assert.match(reward.path, /^\/characters\/\d+#outfits$/);
  }
});

test('player level table covers levels 1-100', () => {
  const pl = systems.playerLevel;
  assert.equal(pl.levels.length, 100);
  assert.equal(pl.levels.at(-1).exp, null);
  assert.ok(pl.totalExp > 0);
});

test('every scratch card says how it is won', () => {
  for (const { howTo: value } of systems.scratchCards.tickets) {
    for (const locale of ['zh', 'vi', 'en', 'ja', 'ru']) assert.ok(value?.[locale], `${value?.zh}: ${locale}`);
  }
});

test('cabin live keeps only the everyday schedule and translated lines', () => {
  const live = systems.cabinLive;
  assert.equal(live.cabins.length, 7);
  assert.ok(live.states.length > 100);
  assert.ok(live.nightWatch.heroes.length > 0);
  assert.deepEqual(live.outside.map((place) => place.id), [9005, 9007, 9008]);
  assert.deepEqual(live.encounters.map((row) => [row.hero, row.lines.length]).sort(), [[4002, 2], [4003, 2], [4004, 2], [5004, 2], [5010, 2], [5011, 2]]);
  assert.equal(live.areas.length, 7);
  for (const value of [...live.areas.flatMap((area) => [area.name, area.description]), ...live.encounters.flatMap((row) => row.lines)].filter(Boolean)) {
    for (const locale of ['vi', 'en', 'ja', 'ru']) assert.ok(value[locale], `${value.zh} lacks ${locale}`);
  }
  for (const value of [...live.cabins.map((c) => c.name), ...live.outside.flatMap((place) => [place.name, place.description]), ...live.states.map((s) => s.doing), ...live.lines.map((l) => l.text)]) {
    assert.ok(value.vi && value.en, `${value.key} lacks vi/en`);
  }
});

test('phone page has gifts with liked characters and translated Tidemark openers', () => {
  const phone = systems.phone;
  assert.equal(phone.gifts.length, 10);
  for (const gift of phone.gifts) assert.ok(gift.bond > 0 && gift.likedBy.length > 0);
  assert.deepEqual(phone.letterDays, [7, 30, 100, 365]);
  assert.deepEqual(phone.tiers.map((tier) => [tier.level, Boolean(tier.heart)]), [[1, false], [3, true], [4, true], [5, true], [7, true]]);
  assert.deepEqual(phone.birthdayReplies.map((reply) => reply.hero), [null, 5001]);
  for (const value of [...phone.tiers.flatMap((tier) => [tier.name, tier.heart]), ...phone.birthdayReplies.map((reply) => reply.text)].filter(Boolean)) {
    for (const locale of ['vi', 'en', 'ja', 'ru']) assert.ok(value[locale], `${value.zh} lacks ${locale}`);
  }
  assert.equal(phone.tidemarks.length, 20);
  for (const card of phone.tidemarks) {
    // The scene around the message, with the player's name filled in.
    for (const language of ['zh', 'vi', 'en', 'ja', 'ru']) {
      assert.ok(card.scene?.[language], `${card.id} scene ${language}`);
      assert.doesNotMatch(card.scene[language], /[{}]/);
      if (language === 'vi' || language === 'en' || language === 'ru') assert.doesNotMatch(card.scene[language], /[\u4e00-\u9fff]/);
    }
    for (const value of [card.open, ...card.topics]) {
      assert.ok(value.vi && value.en, `${value.key} lacks vi/en`);
      assert.doesNotMatch(value.vi + value.en, /[一-鿿]/, `${value.key} has untranslated Chinese`);
    }
  }
});

test('customization lists named avatars with their unlock source and the home backgrounds', () => {
  const { avatars, backgrounds } = systems.customization;
  const kinds = new Set(avatars.map((avatar) => avatar.kind));
  assert.deepEqual([...kinds].sort(), ['affinity', 'character', 'default', 'outfit']);
  for (const avatar of avatars) {
    assert.ok(avatar.hero, `avatar ${avatar.id} has no character`);
    if (avatar.kind === 'outfit') assert.ok(avatar.skin?.vi && avatar.skin?.en, `avatar ${avatar.id} outfit unnamed`);
    if (avatar.kind === 'affinity') assert.ok(avatar.level > 0);
  }
  assert.deepEqual(backgrounds.map((bg) => bg.id), [1, 4]);
  for (const bg of backgrounds) assert.ok(bg.name.vi && bg.name.en);
});

test('phone reaction messages are translated and keep their placeholder', () => {
  const characters = JSON.parse(fs.readFileSync(new URL('../data/normalized/characters.json', import.meta.url), 'utf8'));
  const lines = [...systems.phone.reactionGeneric, ...characters.flatMap((hero) => hero.reactions ?? [])];
  assert.ok(lines.length >= 138);
  for (const { text } of lines) {
    assert.ok(text.vi && text.en, `${text.key} lacks vi/en`);
    assert.doesNotMatch(text.vi + text.en, /[一-鿿]/, `${text.key} has untranslated Chinese`);
    const count = (value) => (value.match(/\{0\}/g) ?? []).length;
    assert.equal(count(text.vi), count(text.zh), `${text.key} vi placeholder`);
    assert.equal(count(text.en), count(text.zh), `${text.key} en placeholder`);
  }
});

test('limited banners carry their featured 5★ rate for the wish calculator', () => {
  const byId = new Map(systems.gacha.map((banner) => [banner.id, banner]));
  assert.equal(byId.get(11).upRate, 0.5);
  assert.equal(byId.get(12).upRate, 0.5);
  assert.equal(byId.get(2).upRate, null);
  assert.equal(byId.get(4).upRate, null);
});

test('hero class, position and damage type match the beta character screen', () => {
  const characters = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'normalized', 'characters.json'), 'utf8'));
  const heroes = new Map(characters.map((hero) => [hero.id, hero]));
  // [id, class, position, damage] as tagged in the beta (2026-12): 零, 利齿, 萨卡多, 西维林, 蝎.
  for (const [id, role, formation, damage] of [
    [5001, 'attack', 'back', 'magic'],
    [5002, 'defense', 'front', 'physical'],
    [5003, 'support', 'back', 'magic'],
    [5004, 'attack', 'middle', 'magic'],
    [5005, 'attack', 'middle', 'physical']
  ]) {
    const hero = heroes.get(id);
    assert.equal(hero.role?.key, role, `${id} role`);
    assert.equal(hero.formation?.key, formation, `${id} formation`);
    assert.equal(hero.damage?.key, damage, `${id} damage`);
  }
});

test('hero class follows Unit.Occupation (FormationBonus: 1 guard, 2 damage, 3 support)', () => {
  const characters = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'normalized', 'characters.json'), 'utf8'));
  const units = new Map(
    table('Unit').map((row) => [row.ID, row])
  );
  const byOccupation = { 1: 'defense', 2: 'attack', 3: 'support' };
  for (const hero of characters) {
    assert.equal(hero.role?.key, byOccupation[units.get(hero.unitId)?.Occupation], `${hero.id} role`);
  }
  const heroes = new Map(characters.map((hero) => [hero.id, hero]));
  // Damage type follows the skill text where Unit.DamageType is stale.
  assert.equal(heroes.get(3003).damage?.key, 'physical');
  assert.equal(heroes.get(3004).damage?.key, 'physical');
});

test('the formation bonus follows FormationBonus and adds up as on the Comicup 33 screen', () => {
  const characters = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'normalized', 'characters.json'), 'utf8'));
  const rows = table('FormationBonus');
  for (const hero of characters) {
    const row = rows.find((entry) => entry.Occupation === hero.role?.id && entry.RareLevel === hero.rareLevel && entry.Value);
    if (!row) assert.equal(hero.teamBonus ?? null, null, `${hero.id} has a bonus the table does not give`);
    else assert.ok(hero.teamBonus.zh.endsWith(`${row.Value / 100}%`), `${hero.id}: ${hero.teamBonus.zh}`);
  }
  const bonus = (id) => characters.find((hero) => hero.id === id).teamBonus;
  assert.equal(bonus(5002).zh, '全队血量上限提升2%');
  assert.equal(bonus(5001).vi, 'Tấn Công cơ bản toàn đội tăng 0,15%');
  // The game leaves the number of supports open: neither a page nor the guide may name one.
  assert.equal(bonus(5003), null);
  const group = systems.guides.find((category) => category.id === 'mechanics').groups.find((entry) => entry.id === 'team');
  assert.deepEqual(group.items.map((item) => item.title.en), ['Defense', 'Attack', 'Support', 'How It Adds Up']);
  assert.doesNotMatch(group.items[2].text.zh, /\d/);
  // Fang, Heming, Severin, Zero and Sacador: the screen showed 2% and 0.3%.
  assert.match(group.items[3].text.zh, /血量上限提升2%，全队基础攻击提升0\.3%/);
});

test('an outfit and the Tidemark it comes with name each other', () => {
  const read = (name) => JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'normalized', name), 'utf8'));
  const characters = read('characters.json');
  const tidemarks = read('tidemarks.json');
  const outfits = characters.flatMap((hero) => hero.outfits.filter((outfit) => outfit.tidemarkPath).map((outfit) => ({ hero, outfit })));
  assert.equal(outfits.length, 20);
  for (const { hero, outfit } of outfits) {
    const card = tidemarks.find((entry) => entry.path === outfit.tidemarkPath);
    assert.equal(card.heroId, hero.id, `${outfit.id} belongs to another character`);
    // The link says "the Tidemark of the same name".
    for (const language of ['zh', 'vi', 'en', 'ja', 'ru']) assert.equal(card.name[language], outfit.name[language], `${outfit.id} ${language}`);
    assert.deepEqual(card.outfit, { path: `${hero.path}#outfits`, imageSrc: outfit.imageSrc });
  }
  assert.equal(tidemarks.filter((card) => card.outfit).length, 20);
});

test('shops and achievements match the beta screens', () => {
  const shops = new Map(systems.shops.map((shop) => [shop.id, shop]));
  const daily = new Map(shops.get(3).items.map((item) => [item.id, item]));
  // Beta 每日补给 limits: advanced badges 4, advanced materials 6, basic badges 9; prices unchanged.
  for (const [id, limit, price] of [[302, 4, 8000], [321, 6, 8000], [327, 9, 2670], [305, 9, 570], [310, 3, 1710]]) {
    assert.equal(daily.get(id).limit, limit, `limit of ${id}`);
    assert.equal(daily.get(id).cost.num, price, `price of ${id}`);
  }
  assert.equal(shops.get(3).name.zh, '每日补给');
  assert.equal(shops.get(4).name.zh, '深海藏秘');
  assert.equal(shops.get(14).name.zh, '源晶兑换');
  assert.equal(daily.get(305).reward.name.zh, '初级希望之种');
  assert.equal(daily.get(310).reward.name.zh, '中级希望之种');
  assert.equal(daily.get(312).reward.name.zh, '初级塑炼试体');
  // Beta achievement screen: 21 / 7 / 23 / 18, 69 in all, each worth 50 赤晶.
  assert.deepEqual(systems.achievements.map((type) => type.entries.length), [21, 7, 23, 18]);
  for (const type of systems.achievements) {
    for (const entry of type.entries) {
      assert.ok(entry.title?.vi && entry.title?.en, `achievement ${entry.id} has vi/en`);
      assert.equal(entry.rewards[0]?.num, 50);
    }
  }
});

test('the star-upgrade system uses the beta name 重构 / Tái Cấu Trúc / Reconstruction', () => {
  const items = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'normalized', 'items.json'), 'utf8'));
  const notes = items.filter((item) => /^21[345]\d{3}$/.test(String(item.id)) && item.description?.zh);
  assert.ok(notes.length >= 26);
  for (const item of notes) {
    assert.match(item.description.zh, /重构等级/);
    assert.match(item.description.vi, /Tái Cấu Trúc/);
    assert.match(item.description.en, /Reconstruction/);
  }
});

test('the deck skills show their numbers, not the slots of the table', () => {
  assert.doesNotMatch(JSON.stringify(systems.sdeck), /\{(?:P\d[a-z]?|Dur)\}/);
  // The rules of a card carry the numbers of its row, so no "{Field}" may be left (deck-card-rules.json).
  const cards = systems.sdeck.units;
  assert.equal(cards.length, 41);
  assert.equal(cards.filter((card) => card.rules).length, 41);
  for (const { name, rules } of cards.filter((card) => card.rules)) {
    for (const locale of ['zh', 'vi', 'en', 'ja', 'ru']) assert.ok(rules[locale] && !/[{}]|NaN|undefined/.test(rules[locale]), `${name.zh}: ${locale} rules`);
  }
  // Whom it is good against and whom it fears; Piece, the energy card, is good against nobody.
  assert.deepEqual(cards.filter((card) => !card.beats).map((card) => card.name.zh), ['皮皮']);
  assert.ok(cards.every((card) => card.fears));
  for (const { name, beats, fears } of cards) {
    for (const node of [beats, fears].filter(Boolean)) {
      for (const locale of ['zh', 'vi', 'en', 'ja', 'ru']) assert.ok(node[locale] && !/[{}]|NaN|undefined/.test(node[locale]), `${name.zh}: ${locale} matchups`);
    }
  }
  const text = JSON.stringify(systems.sdeck);
  // 2500 milliseconds and 150 percent, with the decimal mark of the language.
  assert.match(text, /quái hạng nặng chỉ bị 2,5 giây/);
  assert.match(text, /heavy units only for 2\.5s/);
  assert.match(text, /quái bị mê hoặc có tấn công ×1,5/);
  assert.match(text, /×3 HP, ×2 attack/);
});

test('the deck shows the commander skills in use, and every card under a name of the mode', () => {
  const { sdeck } = systems;
  const pool = table('SdCommander').filter((row) => row.Pool === 1);
  const types = sdeck.commanderTypes.map((type) => type.id);
  assert.deepEqual(types, ['active', 'passive']);
  assert.equal(sdeck.commanders.length, pool.length);
  for (const commander of sdeck.commanders) assert.ok(types.includes(commander.type) && hasText(commander.name) && hasText(commander.description), commander.id);
  // The Chinese name is the one of the mode; two cards are filed there under what they wear.
  const names = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'localization', 'deck-card-rules.json'), 'utf8')).names;
  const texts = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'source', 'StringCn_zh-Hans.textmap.json'), 'utf8'));
  const filed = { Flamethrower: 'Helmet', Armorman: 'Shield' };
  for (const [kind, name] of Object.entries(names)) assert.equal(name.zh, texts[`UI.SDeck.Name.${filed[kind] ?? kind}`], kind);
});

test('the deck rules give the Ship Energy that the card of Piece makes', () => {
  const { P1: energy } = table('SdUnit').find((row) => row.Kind === 'Piece');
  const { rules } = systems.sdeck.modes.find((mode) => mode.id === 'normal');
  for (const [locale, name] of Object.entries({ zh: '皮皮', vi: 'Piece', en: 'Piece', ja: 'ピース' })) {
    const line = rules[0][locale].split('\n').find((text) => text.includes(name) && text.includes('+'));
    assert.deepEqual(line.slice(line.indexOf(name)).match(/\+\d+/g), [`+${energy}`, `+${energy * 2}`], `${locale}: ${line}`);
  }
});

test('deck rewards give what the table of the game holds for each goal', () => {
  // The lines of the text map ("赤晶×100、贝里×20000…") still name the rewards of an earlier build.
  const goals = new Map(table('SdReward').map((row) => [row.ID, row]));
  const rewards = new Map(systems.sdeck.rewards.map((entry) => [entry.id, entry]));
  assert.deepEqual([...rewards.values()].map((entry) => entry.once), [false, false, false, false, false, false, true, true]);
  for (const entry of rewards.values()) {
    assert.ok(entry.goal?.vi && entry.goal?.en && !/\{0\}/.test(entry.goal.vi), `goal of ${entry.id}`);
    for (const reward of entry.rewards) assert.ok(reward.name?.vi && reward.name?.en && reward.path, `item ${reward.id} of ${entry.id}`);
    assert.deepEqual(entry.rewards.map((reward) => [reward.id, reward.num]), goals.get(entry.id).Rewards.map((reward) => [reward.ID, reward.Num]), `goal ${entry.id}`);
  }
});

test('mini-games list what they give in the main game', () => {
  const rows = table('MiniGameReward');
  const paid = (game) => rows.filter((row) => row.ActKey === game);
  assert.equal(systems.expedition.milestones.length, paid('td').length);
  assert.equal(systems.blockGame.milestones.length, paid('goose').length);
  for (const { kind, need, rewards } of [...systems.expedition.milestones, ...systems.blockGame.milestones]) {
    assert.ok(rewards.length && rewards.every((reward) => reward.name?.vi && reward.name?.en && reward.num > 0), kind);
    assert.ok(kind === 'daily' || need > 0, kind);
  }
  // Every row of the kitchen shop is on the page with its own price, not the number in the good's name.
  const sold = systems.lemonKitchen.goods.filter((good) => good.sale);
  assert.deepEqual(new Set(sold.map((good) => good.sale.cost)), new Set(paid('lemon').map((row) => row.CostCoin)));
  assert.equal(sold.length, paid('lemon').length);
  for (const { id, sale } of sold) assert.ok(['week', 'month'].includes(sale.cycle) && sale.limit > 0 && sale.rewards.length, id);
});

test('scratch cards: the chances add up and a run pays what it hits', () => {
  const { tickets, currency } = systems.scratchCards;
  assert.equal(tickets.length, table('ScratchTicket').length);
  assert.ok(currency.name.vi);
  for (const ticket of tickets) {
    assert.ok(ticket.name.vi && ticket.name.en && ticket.bonus.name.vi);
    assert.ok(Math.abs(ticket.prizes.reduce((sum, prize) => sum + prize.chance, 0) - 1) < 1e-9);
    assert.ok(averageReturn(ticket) > 0.5 && averageReturn(ticket) < 1.2, `${ticket.id}: ${averageReturn(ticket)}`);
    assert.ok(profitChance(ticket) > 0 && profitChance(ticket) < 0.5);
    // The highest roll is the card without a prize, the lowest the best prize.
    assert.equal(scratch(ticket, 3, () => 0.999999999).won, 0);
    assert.equal(scratch(ticket, 3, () => 0).won, 3 * ticket.prizes[0].amount);
  }
});

test('every feature with a condition says what opens it', () => {
  const rows = table('Function').filter((row) => row.UnlockList?.length && !row.Closed);
  assert.equal(systems.playerLevel.unlocks.length, rows.length);
  for (const { id, name, stage, level } of systems.playerLevel.unlocks) assert.ok(name?.vi && name?.en && (stage?.index || level), String(id));
});

test('the equipment system says what the Equip tables say', () => {
  const { rules, qualities, subAttrs, subRoll, mainSlots, mainValues, materials, recommended } = systems.equipment;
  const pieces = table('Equip');
  assert.equal(rules.zh, texts['UI.Equip.EnhanceRule2']);
  assert.deepEqual(qualities.map((quality) => [quality.star, quality.maxLevel, quality.baseExp]), [[1, 3, 60], [2, 6, 140], [3, 9, 320], [4, 12, 720], [5, 15, 1600]]);
  for (const quality of qualities) {
    // Every piece of a rarity is the same in this, so one row stands for all.
    for (const piece of pieces.filter((row) => row.Rare === quality.rare)) {
      assert.deepEqual([piece.Star, piece.MaxLevel, piece.BaseExp], [quality.star, quality.maxLevel, quality.baseExp]);
    }
    assert.equal(quality.expSteps.length, quality.maxLevel);
    assert.equal(quality.subStart.reduce((sum, entry) => sum + entry.chance, 0), 1);
  }
  // equipment.mainStatsNote says 90–110%, and one roll of a sub-stat has no spread but this.
  for (const row of table('EquipQuality')) assert.deepEqual([row.MainRandMin, row.MainRandMax], [900, 1100]);
  for (const row of table('EquipSubAttr')) assert.equal(row.SubMin, row.SubMax);
  assert.deepEqual(subRoll, [850, 1100]);
  assert.equal(subAttrs.length, 18);
  assert.ok(Math.abs(subAttrs.reduce((sum, row) => sum + row.chance, 0) - 1) < 1e-9);
  assert.deepEqual(mainSlots.map((slot) => slot.position), [8, 9, 10, 11, 12, 13]);
  for (const { types } of mainSlots) {
    for (const type of types) for (const { rare } of qualities) assert.ok(mainValues.some((row) => row.type === type && row.rare === rare), `no value for ${type} at ${rare}`);
  }
  assert.deepEqual(materials.map((row) => [row.path, row.exp]), [['/items/410001', 100], ['/items/410002', 400], ['/items/410003', 1000]]);
  assert.deepEqual(recommended.suits.map((suit) => suit.pieces), [4, 2, 4]);
  for (const suit of recommended.suits) assert.match(suit.path, /^\/equipment\/\d+$/);
});
