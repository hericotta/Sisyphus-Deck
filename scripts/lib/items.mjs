/**
 * The items of the game, one record each: goods, currencies, choice boxes, guild
 * supplies and what the farm and the wild give. Tidemarks, equipment and dishes
 * have pages of their own and are not repeated here.
 *
 * buildItems() makes the records, linkItems() adds where each one comes from and
 * what it is for once every other part of the data exists, and itemRedirects()
 * keeps the two older kinds of address (/items/itemdb-…, /source-items/…) working.
 */
const SOURCE_FILE = 'ScarletTide-ZeroEra-GameTables.zip';

const ITEM_TABLES = [
  { table: 'Goods', name: 'StringID', text: 'StringDesID' },
  { table: 'Res', name: 'StringID', text: 'DesStringID' },
  { table: 'Box', name: 'StringID', text: 'StringDesID' },
  { table: 'UnionGoods', name: 'Name', text: 'Des' },
  { table: 'GatherObjects', name: 'StringID', text: 'StringDesID' }
];

/** The groups of /items, in the order the page shows them. */
const ITEM_CATEGORIES = [
  'currency', 'key', 'exp', 'breakthrough', 'ability', 'notes', 'echo', 'usable', 'gift', 'box', 'gather', 'guild', 'special'
];
const TABLE_CATEGORY = { Res: 'currency', Box: 'box', UnionGoods: 'guild', GatherObjects: 'gather' };
// The first digits of a Goods ID are its group; the tables that spend the goods
// agree (tests/items.test.mjs).
const GOODS_CATEGORY = [
  [/^1[01]0/, 'usable'],
  [/^21/, 'notes'],
  [/^22/, 'breakthrough'],
  [/^25000[12]$/, 'key'],
  [/^25/, 'currency'],
  [/^26/, 'echo'],
  [/^(30|41|42)/, 'exp'],
  [/^31/, 'ability'],
  [/^39/, 'special'],
  [/^82/, 'gift']
];

const goodsCategory = (id) => GOODS_CATEGORY.find(([pattern]) => pattern.test(String(id)))?.[1] ?? null;

/** Kinds of names the game's text has: prefix of the name key → group, prefix of the text key. */
const NAME_ONLY = {
  Material: ['material', 'MaterialDes'],
  Expitem: ['exp', 'ExpitemDes'],
  Resource: ['resource', 'ResourceDes'],
  Medic: ['medicine', 'MedicDes'],
  Food: ['food', 'FoodDes'],
  Craft: ['food', 'CraftDes'],
  EquipName: ['equipment', 'EquipDes'],
  Blueprintname: ['blueprint', 'BlueprintDes']
};
const NAME_ONLY_CATEGORIES = [...new Set(['notes', 'echo', ...Object.values(NAME_ONLY).map(([category]) => category)])];

/** Rewards and costs are {Type, ID, Num}; Type says which table the ID is in. */
const REWARD_TABLE = { 1: 'Res', 2: 'Goods', 5: 'UnionGoods' };

const LOCALES = ['zh', 'vi', 'en'];

/** The part of a designer's comment that names the thing, without the note in brackets. */
function headOf(value) {
  if (!value) return null;
  const cut = (text) => (typeof text === 'string' ? text.replace(/\s*[（(].*$/s, '') : text);
  return { ...value, ...Object.fromEntries(LOCALES.map((locale) => [locale, cut(value[locale])])) };
}

/** "<name>的描述" is a stand-in the game still has for some descriptions. */
const isStub = (text) => !text?.zh || /的?描述$/.test(text.zh);

function usedStrings(tables) {
  const used = new Set();
  const walk = (value) => {
    if (typeof value === 'string') used.add(value);
    else if (value && typeof value === 'object') for (const child of Object.values(value)) walk(child);
  };
  walk(tables);
  return used;
}

/**
 * @param tables   game tables by name
 * @param textKeys every key of the text map
 * @param localize key → localized text
 * @param iconSrc, portraitSrc  picture of an item, or the portrait that stands in for it
 *
 * Returns the records, the lookups `itemFor({ Type, ID })`, `itemOf(table, id)` and
 * `itemNamed(nameKey)`, and `nameFromComments(translate)`: a few rows have no name in
 * the game's text yet and take it from the designers' comment.
 */
export function buildItems({ tables, textKeys, localize, iconSrc, portraitSrc }) {
  const items = [];
  const byRow = new Map();
  const byNameKey = new Map();
  const unnamed = new Map();
  const exp = new Map([...(tables.EquipMaterial ?? []), ...(tables.SubCardMaterial ?? [])].map((row) => [row.ID, row.Exp]));

  for (const { table, name: nameField, text: textField } of ITEM_TABLES) {
    for (const row of tables[table] ?? []) {
      const nameKey = textKeys.has(row[nameField]) ? row[nameField] : null;
      // Activity points: a picture for the task screen, not something a player keeps.
      if (!nameKey && (row.ItemType === 9 || table === 'GatherObjects')) continue;
      const rowKey = `${table}:${row.ID}`;
      // Versions with an expiry date share the name of the plain one.
      if (nameKey && byNameKey.has(nameKey)) {
        byRow.set(rowKey, byNameKey.get(nameKey));
        continue;
      }
      const id = table === 'GatherObjects' ? Number(nameKey.split('.')[1]) : row.ID;
      const text = textKeys.has(row[textField]) ? localize(row[textField]) : null;
      const item = {
        key: `item:${id}`,
        id,
        slug: String(id),
        path: `/items/${id}`,
        name: nameKey ? localize(nameKey) : null,
        description: isStub(text) ? null : text,
        category: TABLE_CATEGORY[table] ?? goodsCategory(id) ?? 'special',
        inGame: true,
        iconSrc: iconSrc(row.Icon) ?? portraitSrc(table, row.ID),
        rareLevel: row.RareLevel ?? null,
        // What one of it is worth: EXP, Affinity for a gift.
        exp: row.ItemType === 3 ? row.RestoreNum ?? null : exp.get(row.ID) ?? null,
        affinity: row.ItemType === 11 ? row.RestoreNum ?? null : null,
        provenance: { sourceFile: SOURCE_FILE, sourceTable: table, originalId: row.ID }
      };
      items.push(item);
      byRow.set(rowKey, item);
      if (nameKey) byNameKey.set(nameKey, item);
      else unnamed.set(item, row.Comment);
    }
  }

  // Names no table uses: content that is written but not in this version. A name
  // that is written more than once is listed once.
  const used = usedStrings(tables);
  const byName = new Map(items.filter((item) => item.name).map((item) => [item.name.zh, item]));
  for (const nameKey of textKeys) {
    const [, prefix, number] = /^([A-Za-z]+)\.(\d+)$/.exec(nameKey) ?? [];
    if (!NAME_ONLY[prefix] || used.has(nameKey)) continue;
    const name = localize(nameKey);
    if (!name.zh || name.zh === '无') continue;
    if (byName.has(name.zh)) {
      byNameKey.set(nameKey, byName.get(name.zh));
      continue;
    }
    const [kind, textPrefix] = NAME_ONLY[prefix];
    const textKey = `${textPrefix}.${number}`;
    const text = textKeys.has(textKey) ? localize(textKey) : null;
    const category = goodsCategory(number);
    const item = {
      key: `name:${number}`,
      id: Number(number),
      slug: number,
      path: `/items/${number}`,
      name,
      description: isStub(text) ? null : text,
      // The Notes and Echoes of characters who are not in the game yet.
      category: category === 'notes' || category === 'echo' ? category : kind,
      inGame: false,
      iconSrc: null,
      rareLevel: null,
      exp: null,
      affinity: null,
      provenance: { sourceFile: 'StringCn_zh-Hans.textmap.json', originalId: nameKey }
    };
    items.push(item);
    byName.set(name.zh, item);
    byNameKey.set(nameKey, item);
  }

  const itemOf = (table, id) => byRow.get(`${table}:${id}`) ?? null;
  return {
    items,
    itemOf,
    itemNamed: (nameKey) => byNameKey.get(nameKey) ?? null,
    itemFor: (reward) => itemOf(REWARD_TABLE[reward?.Type], reward?.ID),
    nameFromComments(translate) {
      for (const [item, comment] of unnamed) item.name = headOf(translate(comment));
    }
  };
}

/** What a drop pack gives: each reward with its chance (1 = always). */
function dropContents(tables) {
  const packs = new Map((tables.Drop ?? []).map((row) => [row.ID, row]));
  const pools = new Map((tables.DropPool ?? []).map((row) => [row.ID, row]));
  return (dropId) =>
    (packs.get(dropId)?.DropPoolIds ?? []).flatMap((poolId) => {
      const pool = pools.get(poolId);
      const rewards = pool?.RewardPools ?? [];
      const total = rewards.reduce((sum, reward) => sum + (reward.Weight ?? 0), 0);
      return rewards.map((reward) => ({
        reward,
        chance: ((pool.DropRate ?? 1000) / 1000) * (rewards.length > 1 && total ? (reward.Weight ?? 0) / total : 1)
      }));
    });
}

/**
 * Fill `sources` and `uses` of every item and put the list in the order of its
 * groups. Both are lists of `{ kind, entries }`; an entry is a page (`name`, `path`,
 * picture) or, for a part of the game without entries of its own, a `way` the item
 * page has a label for.
 */
export function linkItems({ items, itemFor, itemOf, tables, stages, characters, tidemarks, enemies, recipes, systems }) {
  const itemById = new Map(items.filter((item) => item.inGame).map((item) => [String(item.id), item]));
  const [cree, core, crystal, vigor] = [5, 6, 7, 8].map((id) => itemOf('Res', id));
  const links = new Map(items.map((item) => [item, { sources: new Map(), uses: new Map() }]));
  const add = (item, side, kind, entry) => {
    if (!item) return;
    const groups = links.get(item)[side];
    if (!groups.has(kind)) groups.set(kind, []);
    groups.get(kind).push(entry);
  };
  const page = ({ name, path, iconSrc = null, rareLevel = null }) => ({ name, path, iconSrc, rareLevel });
  /** One entry for a whole list of rewards: how much of the item all of them give. */
  const addTotals = (side, kind, way, path, lists) => {
    const totals = new Map();
    for (const reward of lists.flat(2)) {
      const item = reward && itemFor(reward);
      if (item) totals.set(item, (totals.get(item) ?? 0) + (reward.Num ?? 0));
    }
    for (const [item, num] of totals) add(item, side, kind, { way, path, num });
  };
  const rows = (table, keep = () => true) => (tables[table] ?? []).filter(keep);
  const rewards = (list) => list.map((row) => row.RewardList ?? []);
  const boxes = (keep) => rewards(rows('ProgressBox', (row) => keep(row.Type)));

  // ---- Where from: again and again ----
  addTotals('sources', 'repeat', 'daily', '/tasks#tasks-daily', rewards(rows('TaskDaily')));
  addTotals('sources', 'repeat', 'dailyActivity', '/tasks#tasks-daily', boxes((type) => type === 1));
  addTotals('sources', 'repeat', 'weekly', '/tasks#tasks-weekly', rewards(rows('TaskWeekly')));
  addTotals('sources', 'repeat', 'weeklyActivity', '/tasks#tasks-weekly', boxes((type) => type === 3));
  const signIn = (type) => rows('LoginReward', (row) => row.Type === type).map((row) => [...(row.RegularRewardList ?? []), ...(row.ExtraRewardList ?? [])]);
  addTotals('sources', 'repeat', 'monthlyLogin', null, signIn(1));
  addTotals('sources', 'repeat', 'deckDaily', '/deck-battle#deck-rewards', rows('SdReward', (row) => row.Level === 1 && [1, 2, 3].includes(row.Type)).map((row) => row.Rewards ?? []));
  addTotals('sources', 'repeat', 'guildDonate', null, rewards(rows('UnionDonate', (row) => !row.Cost)));

  // ---- Where from: once ----
  addTotals('sources', 'once', 'main', '/tasks#tasks-main', rewards(rows('TaskMain')));
  addTotals('sources', 'once', 'novice', '/tasks#tasks-novice', [...rewards(rows('TaskNovice')), ...boxes((type) => type === 2)]);
  addTotals('sources', 'once', 'achievements', '/achievements', rewards(rows('TaskAchievement', (row) => row.Open !== 0)));
  addTotals('sources', 'once', 'chapterProgress', '/stages', boxes((type) => type > 300 && type < 400));
  addTotals('sources', 'once', 'abyss', '/abyss', boxes((type) => type === 1001));
  addTotals('sources', 'once', 'affinity', '/characters', rewards(rows('HobbyLevel')));
  addTotals('sources', 'once', 'noviceLogin', null, signIn(2));
  addTotals('sources', 'once', 'starting', null, rows('PlayerInit').map((row) => [row.Reward]));

  // ---- Where from: stages, enemies in the field ----
  const contents = dropContents(tables);
  const stageById = new Map(stages.map((stage) => [stage.id, stage]));
  const floorDungeon = new Map(systems.resDungeons.flatMap((dungeon) => dungeon.stages.map((floor) => [floor.id, dungeon])));
  /** One entry for all floors of a dungeon that give an item: every run on its own, first clears added up. */
  const floors = new Map();
  for (const row of rows('Stage')) {
    const stage = stageById.get(row.ID);
    if (!stage) continue;
    const dungeon = floorDungeon.get(row.ID);
    for (const [kind, packId] of [['stage', row.DropID], ['dungeon', row.RepeatDropID]]) {
      for (const { reward, chance } of contents(packId)) {
        const item = itemFor(reward);
        if (!item) continue;
        if (!dungeon) {
          add(item, 'sources', kind, { ...page(stage), tag: stage.stageIndex, num: reward.Num, chance });
          continue;
        }
        const key = `${kind}|${dungeon.id}|${item.key}`;
        const seen = floors.get(key);
        if (!seen) {
          const entry = { ...page({ name: stage.chapter.name, path: `/resource-dungeons#res-${dungeon.id}` }), tag: stage.stageIndex, num: reward.Num, max: reward.Num, chance };
          floors.set(key, { entry, first: stage.stageIndex });
          add(item, 'sources', kind, entry);
        } else {
          const { entry, first } = seen;
          entry.tag = `${first}–${stage.stageIndex}`;
          if (kind === 'stage') entry.num = entry.max = entry.num + reward.Num;
          else [entry.num, entry.max] = [Math.min(entry.num, reward.Num), Math.max(entry.max, reward.Num)];
          entry.chance = Math.min(entry.chance, chance);
        }
      }
    }
  }
  const enemyById = new Map(enemies.map((enemy) => [enemy.id, enemy]));
  // Versions of one enemy (`copyOf`) count once, with the page of the first that drops something.
  const packsByEnemy = Map.groupBy(rows('MonsterLevel', (row) => row.DropGoods1), (row) => enemyById.get(row.MonsterID)?.copyOf ?? row.MonsterID);
  for (const levels of packsByEnemy.values()) {
    const enemy = enemyById.get(levels[0].MonsterID);
    if (!enemy) continue;
    const found = new Map();
    for (const packId of new Set(levels.map((row) => row.DropGoods1))) {
      for (const { reward, chance } of contents(packId)) {
        const item = itemFor(reward);
        if (!item) continue;
        const seen = found.get(item) ?? { num: reward.Num, max: reward.Num, chance: 0 };
        found.set(item, { num: Math.min(seen.num, reward.Num), max: Math.max(seen.max, reward.Num), chance: Math.max(seen.chance, chance) });
      }
    }
    for (const [item, amount] of found) add(item, 'sources', 'enemy', { ...page(enemy), ...amount });
  }

  // ---- Shops, recipes, boxes, recruiting ----
  for (const shop of systems.shops) {
    for (const offer of shop.items) {
      const path = `/shops#shop-${shop.id}`;
      const bought = itemById.get(String(offer.reward?.id));
      const paid = offer.cost ? itemById.get(String(offer.cost.id)) : null;
      // Outfits are sold for the same currencies but are no items.
      if (bought && bought.path === offer.reward.path) {
        add(bought, 'sources', 'shop', { name: shop.name, path, num: offer.reward.num, price: offer.cost && { ...page(offer.cost), num: offer.cost.num }, limit: offer.limit, cycle: shop.cycle });
      }
      if (offer.reward?.name) add(paid, 'uses', 'shop', { ...page(offer.reward), path, num: offer.cost?.num, shop: shop.name });
    }
  }
  for (const recipe of recipes) {
    for (const reward of recipe.rewards) if (reward.path) add(itemById.get(String(reward.id)), 'sources', 'recipe', { ...page(recipe), group: recipe.group.name, num: reward.num });
    for (const cost of recipe.costs) if (cost.path) add(itemById.get(String(cost.id)), 'uses', 'recipe', { ...page(recipe), group: recipe.group.name, num: cost.num });
  }
  for (const row of rows('Box')) {
    const box = itemById.get(String(row.ID));
    for (const reward of row.RewardList ?? []) add(itemFor(reward), 'sources', 'box', { ...page(box), num: reward.Num });
  }
  for (const banner of systems.gacha) {
    const entry = { name: banner.name, path: `/gacha#banner-${banner.id}`, iconSrc: null, rareLevel: null };
    if (banner.costItem) add(itemById.get(String(banner.costItem.id)), 'uses', 'recruit', { ...entry, num: banner.costItem.num });
    if (banner.costDiamond) add(crystal, 'uses', 'recruit', { ...entry, num: banner.costDiamond });
  }
  // Two shops exist only inside a mini-game, which sells through them.
  const GAME_SHOP = { 12: [systems.expedition.name, '/expedition'], 13: [systems.blockGame.name, '/piece-blocks'] };
  for (const row of rows('ShopRefreshPool', (offer) => GAME_SHOP[offer.ShopID])) {
    const [name, path] = GAME_SHOP[row.ShopID];
    add(itemFor(row.Reward), 'sources', 'shop', { name, path, num: row.Reward.Num, price: { ...page(itemFor(row.Deduct)), num: row.Deduct.Num }, limit: row.PurchaseLimit ?? null, cycle: null });
  }
  add(core, 'sources', 'once', { way: 'topUp', path: '/top-up' });
  add(vigor, 'uses', 'general', { way: 'enterStages', path: '/stages' });

  // ---- Characters and Tidemarks ----
  const portrait = (row) => page({ ...row, iconSrc: row.assets?.avatarSrc ?? row.assets?.subAvatarSrc ?? null });
  const heroById = new Map(characters.map((hero) => [hero.id, hero]));
  const cardById = new Map(tidemarks.map((card) => [card.id, card]));
  const starCost = Map.groupBy(rows('HeroStar'), (row) => row.HeroID);
  /** Everything an upgrade path costs: [material, amount] pairs of all its steps. */
  const upgradeTotals = (upgrade) => {
    const totals = new Map();
    const count = (pairs) => {
      for (const [key, num] of pairs ?? []) totals.set(key, (totals.get(key) ?? 0) + num);
    };
    for (const [, cree, extra] of upgrade.levels) count([['cree', cree], ...(extra ?? [])]);
    for (const step of [...upgrade.breaks, ...upgrade.major, ...upgrade.minor]) count(step.cost);
    for (const skill of upgrade.skills) for (const cost of skill.costs) count(cost);
    return totals;
  };
  for (const hero of characters) {
    const totals = hero.upgrade ? upgradeTotals(hero.upgrade) : new Map();
    for (const { DeductList } of starCost.get(hero.id) ?? []) for (const cost of DeductList ?? []) if (cost.Type === 2) totals.set(cost.ID, (totals.get(cost.ID) ?? 0) + cost.Num);
    for (const [key, num] of totals) if (num) add(key === 'cree' ? cree : itemById.get(String(key)), 'uses', 'character', { ...portrait(hero), num });
  }
  for (const card of tidemarks) {
    for (const [key, num] of card.upgrade ? upgradeTotals(card.upgrade) : []) if (num) add(key === 'cree' ? cree : itemById.get(String(key)), 'uses', 'tidemark', { ...portrait(card), num });
  }
  // Drawing the same character or Tidemark again turns the copy into its Notes or Echo,
  // and once those are no longer needed into an exchange currency.
  for (const [id, copies] of Map.groupBy([...rows('Hero'), ...rows('SubCard')], (row) => row.DisassembleItem)) {
    const rarities = copies.map((row) => (heroById.get(row.ID) ?? cardById.get(row.ID))?.rareLevel).filter(Boolean);
    add(itemOf('Goods', id), 'sources', 'repeat', { way: 'spareCopies', path: '/gacha', num: copies[0].DisassembleItemNum, rarities: [...new Set(rarities)].sort() });
  }
  for (const hero of rows('Hero')) if (hero.SameItemIDs && heroById.has(hero.ID)) add(itemById.get(String(hero.SameItemIDs)), 'sources', 'duplicate', portrait(heroById.get(hero.ID)));
  for (const card of tidemarks) {
    for (const row of rows('SubCardBreak', (entry) => entry.SubCardID === card.id)) {
      for (const cost of row.DeductList ?? []) {
        const echo = itemFor(cost);
        if (echo?.category === 'echo' && !links.get(echo).sources.get('duplicate')?.some((entry) => entry.path === card.path)) add(echo, 'sources', 'duplicate', portrait(card));
      }
    }
  }

  // ---- What the rest is for ----
  for (const row of rows('Goods', (goods) => goods.ItemType === 3)) add(itemById.get(String(row.ID)), 'uses', 'general', { way: 'levelCharacter', path: '/planner' });
  for (const row of rows('SubCardMaterial')) add(itemById.get(String(row.ID)), 'uses', 'general', { way: 'levelTidemark', path: '/planner' });
  for (const row of rows('EquipMaterial')) add(itemById.get(String(row.ID)), 'uses', 'general', { way: 'enhanceEquipment', path: '/equipment' });
  for (const chat of systems.phone.items) add(itemById.get(String(chat.id)), 'uses', 'general', { way: 'chat', path: '/phone#ph-items' });
  for (const gift of systems.phone.gifts) {
    const item = itemById.get(String(gift.id));
    for (const heroId of gift.likedBy ?? []) if (heroById.has(heroId)) add(item, 'uses', 'gift', portrait(heroById.get(heroId)));
  }
  const LIFE_SECTION = { 1: 'plants', 3: 'insects', 4: 'crops', 5: 'pests' };
  for (const row of rows('GatherObjects')) {
    const way = LIFE_SECTION[row.Type];
    add(itemOf('GatherObjects', row.ID), 'sources', 'repeat', { way, path: `/life#life-${way}` });
  }
  addTotals('uses', 'general', 'guildBuilding', null, rows('UnionBuildingLv').map((row) => row.DeductList ?? []));

  // Boxes let the player choose one of these.
  for (const row of rows('Box')) {
    const box = itemById.get(String(row.ID));
    box.choices = (row.RewardList ?? []).map((reward) => {
      if (reward.Type === 3) return { ...portrait(heroById.get(reward.ID)), num: reward.Num };
      if (reward.Type === 8) return { ...portrait(cardById.get(reward.ID)), num: reward.Num };
      return { ...page(itemFor(reward)), num: reward.Num };
    });
  }

  const byAmount = (a, b) => (b.num ?? 0) - (a.num ?? 0);
  for (const [item, { sources, uses }] of links) {
    for (const kind of ['character', 'tidemark']) uses.get(kind)?.sort(byAmount);
    const groups = (map, order) => order.filter((kind) => map.has(kind)).map((kind) => ({ kind, entries: map.get(kind) }));
    item.sources = groups(sources, ['repeat', 'dungeon', 'enemy', 'shop', 'recipe', 'box', 'duplicate', 'once', 'stage']);
    item.uses = groups(uses, ['general', 'recruit', 'character', 'tidemark', 'gift', 'recipe', 'shop']);
  }

  const place = (item) => (item.inGame ? ITEM_CATEGORIES : NAME_ONLY_CATEGORIES).indexOf(item.category);
  items.sort((a, b) => Number(b.inGame) - Number(a.inGame) || place(a) - place(b) || a.id - b.id);
}

/** Old address → new address, for every item page the site has had. */
export function itemRedirects({ tables, dump, itemOf, itemNamed, upcomingTidemarks }) {
  const redirects = {};
  const slug = (value) => String(value).toLowerCase();
  const ownPage = {
    Equip: (id) => `/equipment/${id}`,
    SubCard: (id) => `/tidemarks/${id}`,
    Recipe: (id) => `/recipes/recipe-${id}`,
    ItemCompose: (id) => `/recipes/compose-${id}`,
    EquipMaterial: (id) => itemOf('Goods', id)?.path,
    SubCardMaterial: (id) => itemOf('Goods', id)?.path
  };
  for (const table of ['Goods', 'Res', 'Box', 'UnionGoods', ...Object.keys(ownPage)]) {
    for (const row of tables[table] ?? []) redirects[`/source-items/${slug(table)}-${row.ID}`] = ownPage[table]?.(row.ID) ?? itemOf(table, row.ID)?.path ?? '/items';
  }
  // Names in the item dump whose thing has a page elsewhere.
  const otherPage = new Map([
    ...(tables.Equip ?? []).map((row) => [row.StringID, ownPage.Equip(row.ID)]),
    ...(tables.SubCard ?? []).map((row) => [row.Name, ownPage.SubCard(row.ID)]),
    ...(tables.Recipe ?? []).map((row) => [row.StringID, ownPage.Recipe(row.ID)])
  ]);
  const upcoming = new Set(upcomingTidemarks.map((card) => String(card.id)));
  for (const { id, type } of dump) {
    const nameKey = `${type}.${id}`;
    const target =
      itemNamed(nameKey)?.path ??
      otherPage.get(nameKey) ??
      (upcoming.has(String(id)) ? `/tidemarks/${id}` : type === 'Exp' ? '/life' : '/items');
    redirects[`/items/itemdb-${id}-${slug(type)}`] = target;
  }
  return redirects;
}
