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

test('top-up page lists the nine recharge tiers and flags the unbuilt month card', () => {
  const topUp = systems.topUp;
  assert.equal(topUp.packs.length, 9);
  assert.deepEqual(topUp.packs.map((p) => p.priceCny), [6, 18, 30, 68, 98, 128, 198, 328, 648]);
  for (const pack of topUp.packs) assert.equal(pack.firstBonus, pack.base);
  assert.deepEqual(topUp.coreToCrystal, { cost: 1, gain: 1 });
  assert.equal(topUp.monthCard.developed, false);
});

test('gacha odds curves reproduce the in-game consolidated 5★ rates', () => {
  const byId = Object.fromEntries(systems.gachaOdds.map((curve) => [curve.id, curve]));
  assert.equal(byId.character.hard, 70);
  assert.equal(byId.character.softStart, 51);
  assert.equal(byId.character.rate.toFixed(4), '0.0214');
  assert.equal(byId.tidemark.hard, 50);
  assert.equal(byId.tidemark.rate.toFixed(4), '0.0315');
  for (const curve of systems.gachaOdds) assert.equal(curve.pulls.at(-1).cumulative, 1);
});

test('shops list slotted items with costs and refresh cycles', () => {
  const byId = Object.fromEntries(systems.shops.map((shop) => [shop.id, shop]));
  assert.ok(!byId[2] && !byId[12] && !byId[13], 'guild and hidden mini-game shops are left out');
  assert.equal(byId[4].cycle, 'week');
  assert.equal(byId[14].cycle, 'month');
  assert.ok(byId[3].items.length > 20);
  for (const shop of systems.shops) for (const item of shop.items) assert.ok(item.cost && item.cost.num > 0, `shop ${shop.id} item ${item.id} has no cost`);
});

test('player level table covers levels 1-100', () => {
  const pl = systems.playerLevel;
  assert.equal(pl.levels.length, 100);
  assert.equal(pl.levels.at(-1).exp, null);
  assert.ok(pl.totalExp > 0);
});

test('cabin live keeps only the everyday schedule and translated lines', () => {
  const live = systems.cabinLive;
  assert.equal(live.cabins.length, 7);
  assert.ok(live.states.length > 100);
  assert.ok(live.nightWatch.heroes.length > 0);
  for (const value of [...live.cabins.map((c) => c.name), ...live.states.map((s) => s.doing), ...live.lines.map((l) => l.text)]) {
    assert.ok(value.vi && value.en, `${value.key} lacks vi/en`);
  }
});

test('phone page has gifts with liked characters and translated Tidemark openers', () => {
  const phone = systems.phone;
  assert.equal(phone.gifts.length, 10);
  for (const gift of phone.gifts) assert.ok(gift.bond > 0 && gift.likedBy.length > 0);
  assert.deepEqual(phone.letterDays, [7, 30, 100, 365]);
  assert.equal(phone.tidemarks.length, 20);
  for (const card of phone.tidemarks) {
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
    JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'source', 'game-tables', 'ScarletTide-ZeroEra-GameTables', 'Unit.json'), 'utf8')).map((row) => [row.ID, row])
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

test('deck rewards give what the game writes for each goal', () => {
  const texts = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'source', 'StringCn_zh-Hans.textmap.json'), 'utf8'));
  const table = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'source', 'game-tables', 'ScarletTide-ZeroEra-GameTables', 'SdReward.json'), 'utf8'));
  const rewards = new Map(systems.sdeck.rewards.map((entry) => [entry.id, entry]));
  assert.deepEqual([...rewards.values()].map((entry) => entry.once), [false, false, false, false, false, false, true, true]);
  for (const entry of rewards.values()) {
    assert.ok(entry.goal?.vi && entry.goal?.en && !/\{0\}/.test(entry.goal.vi), `goal of ${entry.id}`);
    for (const reward of entry.rewards) assert.ok(reward.name?.vi && reward.name?.en && reward.path, `item ${reward.id} of ${entry.id}`);
    // The line of the game ("赤晶×50、基础强化匣×2…") names the items of both reward levels.
    const line = texts[table.find((row) => row.ID === entry.id).DescKey];
    if (line) assert.deepEqual(entry.rewards.map((reward) => reward.num).sort(), [...line.matchAll(/×(\d+)/g)].map((match) => Number(match[1])).sort(), line);
  }
});
