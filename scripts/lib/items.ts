import type { GameTables, Reward, Row, TableName } from './game-tables.ts';
import type { buildShops } from './systems/economy.ts';
import type { buildPhone } from './systems/phone.ts';
import type { Build, Character, Cost, GameText, Needs, PageRef, Src, Text, UpgradePlan } from './types.ts';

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

type ItemTable = 'Goods' | 'Res' | 'Box' | 'UnionGoods' | 'GatherObjects';
/** A row of any of them: each table has a part of the fields. */
type ItemRow = Row & Partial<GameTables['Goods'][number] & GameTables['UnionGoods'][number]> & Record<string, unknown>;

const ITEM_TABLES: { table: ItemTable; name: string; text: string }[] = [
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
const TABLE_CATEGORY: Record<string, string> = { Res: 'currency', Box: 'box', UnionGoods: 'guild', GatherObjects: 'gather' };
// The first digits of a Goods ID are its group; the tables that spend the goods
// agree (tests/items.test.mjs).
const GOODS_CATEGORY: [RegExp, string][] = [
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

const goodsCategory = (id: number | string) => GOODS_CATEGORY.find(([pattern]) => pattern.test(String(id)))?.[1] ?? null;

/** Kinds of names the game's text has: prefix of the name key → group, prefix of the text key. */
const NAME_ONLY: Record<string, [string, string]> = {
  Material: ['material', 'MaterialDes'],
  Expitem: ['exp', 'ExpitemDes'],
  Resource: ['resource', 'ResourceDes'],
  Medic: ['medicine', 'MedicDes'],
  Food: ['food', 'FoodDes'],
  Craft: ['food', 'CraftDes'],
  EquipName: ['equipment', 'EquipDes'],
  Blueprintname: ['blueprint', 'BlueprintDes'],
  Box: ['box', 'BoxDes'],
  Useable: ['usable', 'UseableDes']
};
/** Tables name three icons otherwise than the file is called. */
const ICON_FILE: Record<string, string> = {
  propitiators_teardrop: 'tear_of_gratitude', sentinels_eye: 'the_sentinels_eye', sacadors_personal_letter: 'Sacador_personal_letter'
};
/** `from`, `from + 1`, … each with the next of the icons ("cook_" + …). */
const run = (from: number, prefix: string, names: string) => names.split(' ').map((name, index): [number, string] => [from + index, `${prefix}${name}`]);
/**
 * Icons of the items the texts alone name. The order is that of the game's own list of icons
 * (ItemIconTable of the client), which runs along with the IDs; an item it does not settle has none.
 */
const ITEM_ICON = new Map<number, string>([
  ...run(200001, '', 'basic_copper rust_proof_gear cold_flame_magnet calamity_core sturdy_iron suede striped_sash obsidian_screw obsidian_crow_feather moonstone damaged_movement super_conducting_silver composite_bone beast_sabertooth curse_forged_dragonheart golden_mane sunstone scarlet_agate plague_core chaos_stone magic_black_crystal'),
  ...run(201001, 'craft_', 'glassstone regmetal beastess'),
  [230025, 'honey'], [230028, 'fresh_fish'], [230029, 'beef'], [230030, 'flax_fiber'],
  [251001, 'ie_spring_coin'], [252001, 'dorm_wallpaper_victoria'], [252002, 'dorm_wallpaper_nova'],
  // Notes and Echoes of the characters to come.
  [213008, 'yuris_personal_letter'], [214009, 'fs_personal_letter'], [215008, 'Cangqi_personal_letter'], [215009, 'wuyuanluos_personal_letter'], [215012, 'farrar_personal_letter'],
  [265009, 'wuyuanluos_subcard_letter'], [265010, 'coverios_subcard_letter'], [265011, 'mikololos_subcard_letter'], [265012, 'farrars_subcard_letter'],
  // Weapons and the stones for them.
  ...run(500001, '', 'rydons_standard_wand ignas_standard_wand robot_vacuum_cleaner_throne medi-gun_type53 quick-deploy_shield_type47 double-edged_moonblade echoing_trumpet melody_of_cure'),
  [500010, 'historia_agrorum'], [500014, 'miraculous_power'], [500015, 'wasteland_bones'], [500018, 'truncheon_of_time'], [500019, 'vicious_scorpion_tail'], [500021, 'swift_flame'],
  ...run(400001, '', 'rydons_standard_wand_enhancement_stone ignas_standard_wand_enhancement_stone robot_vacuum_cleaner_throne_enhancement_stone medi-gun_type53_enhancement_stone'),
  // Equipment: slot, set, tier (2 to 4), 1. The three tiers of a piece share one icon.
  ...Object.entries({
    5111: 'nautical_cap', 5121: 'nautical_jacket', 5131: 'nautical_shoes',
    5112: 'fog_hat', 5122: 'fog_cloak', 5132: 'fog_shoes', 5142: 'fog_mask', 5152: 'fog_chain',
    5213: 'spade_hat', 5223: 'spade_dress', 5233: 'spade_boots', 5243: 'spade_emblem', 5253: 'spade_watch'
  }).flatMap(([piece, icon]) => [2, 3, 4].map((tier): [number, string] => [Number(`${piece}${tier}1`), icon])),
  // Food, dishes and first aid.
  ...run(800024, 'shop_', 'meat egg milk'),
  [600002, 'nursing_bandage'], [600003, 'pain_relief_spray'], [700005, 'baked_sausage_pudding'],
  ...run(610001, 'craft_', 'basic_first_aid_kit standard_first_aid_kit advanced_first_aid_kit'),
  ...run(710001, 'cook_', 'compressed_cereal_ration canned_ration synthetic_ration'),
  ...run(810001, 'cook_', 'fish_and_fries bread corn_pancake boiled_seafood fruitpie ratatouille seafood_risotto wheat_juice juice corn_chowder steamed_egg_with_seafood cake stargazy_pie fish_in_cream_sauce pot_roast cream_of_mushroom_soup sandwich vegetarians_salad seafood_pot fruit_panna_cotta salmon_roe sashimi tea milk_tea coffee cafe_latte refined_wheat_juice refined_juice steak_with_vegetables grilled_fish_with_mashed_potatoes panfried_mushrooms escargot caviar spiced_wheat_juice spiced_juice'),
  // Boxes and packs.
  [231, 'box_choose_gift_crew'], [290, 'box_choose_gift_fine'],
  ...run(232, '', 'intermediate_universal_talent advanced_universal_talent basic_universal_talent'),
  ...run(241, '', 'basic_universal_badge intermediate_universal_badge advanced_universal_badge'),
  ...run(251, '', 'basic_universal_material intermediate_universal_material advanced_universal_material'),
  ...run(261, 'pack_', 'daily_psyche daily_gift weekly_exp weekly_talent weekly_gift monthly_growth newbie_1 newbie_2 newbie_3 growth_lv20 growth_lv25 growth_lv30 growth_lv35 growth_lv40 growth_lv45 limited_hero_growth limited_gacha_small limited_gacha_large'),
  ...run(820101, '', 'basic_heart_gift_box intermediate_heart_gift_box advanced_heart_gift_box'),
  [390201, 'ie_rebate_ticket'], [390202, 'ie_rebate_monthcard']
]);
const NAME_ONLY_CATEGORIES = [...new Set(['notes', 'echo', ...Object.values(NAME_ONLY).map(([category]) => category)])];

/** Rewards and costs are {Type, ID, Num}; Type says which table the ID is in. */
const REWARD_TABLE: Record<number, ItemTable> = { 1: 'Res', 2: 'Goods', 5: 'UnionGoods' };

/** Things without a name in the game's text yet: what the designers' comment calls them. */
const WORKING_NAME: Record<string, string[]> = {
  'UnionGoods:1': ['金属', 'Kim loại', 'Metal'],
  'UnionGoods:2': ['能源', 'Năng lượng', 'Energy'],
  'UnionGoods:3': ['电解液', 'Dung dịch điện phân', 'Electrolyte']
};
const workingName = (rowKey: string): GameText | null => {
  const [zh, vi, en] = WORKING_NAME[rowKey] ?? [];
  return zh ? { key: null, zh, vi, en, viSource: 'dev-comment', enSource: 'dev-comment', translations: {}, translationSources: {} } : null;
};

/** Where an item comes from or what it is for: a page, or a `way` the item page has a label for. */
interface Entry extends Partial<PageRef> {
  way?: string;
  num?: number;
  max?: number;
  chance?: number;
  chanceMax?: number;
  /** Stage or floors that give it. */
  tag?: string | null;
  price?: (PageRef & { num: number }) | null;
  limit?: number | null;
  cycle?: string | null;
  shop?: Text | null;
  group?: GameText;
  rarities?: number[];
}
type Groups = Map<string, Entry[]>;

export interface Item {
  key: string;
  id: number;
  slug: string;
  path: string;
  name: GameText | null;
  description: GameText | null;
  category: string;
  /** False for a name the game has written but does not use yet. */
  inGame: boolean;
  iconSrc: Src;
  rareLevel: number | null;
  exp: number | null;
  affinity: number | null;
  /** Player stamina that using one restores. */
  vigor: number | null;
  provenance: { sourceFile: string; sourceTable?: string; originalId: number | string };
  /** Filled by linkItems(). */
  sources?: { kind: string; entries: Entry[] }[];
  uses?: { kind: string; entries: Entry[] }[];
  /** What a choice box holds. */
  choices?: (PageRef & { num: number })[];
}

/** "<name>的描述" is a stand-in the game still has for some descriptions. */
const isStub = (text: GameText | null) => !text?.zh || /的?描述$/.test(text.zh);

function usedStrings(tables: object) {
  const used = new Set<string>();
  const walk = (value: unknown) => {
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
 * Returns the records and the lookups `itemFor({ Type, ID })`, `itemOf(table, id)` and
 * `itemNamed(nameKey)`.
 */
export function buildItems({ tables, textKeys, localize, iconSrc, portraitSrc }: {
  tables: Partial<GameTables>;
  textKeys: Set<string>;
  localize: (key: string) => GameText;
  iconSrc: Build['iconSrc'];
  portraitSrc: (table: string, id: number) => Src;
}) {
  const items: Item[] = [];
  const byRow = new Map<string, Item>();
  const byNameKey = new Map<string, Item>();
  const exp = new Map([...(tables.EquipMaterial ?? []), ...(tables.SubCardMaterial ?? [])].map((row) => [row.ID, row.Exp]));

  for (const { table, name: nameField, text: textField } of ITEM_TABLES) {
    for (const row of (tables[table] ?? []) as ItemRow[]) {
      const nameKey = textKeys.has(row[nameField] as string) ? row[nameField] as string : null;
      // Activity points: a picture for the task screen, not something a player keeps.
      if (!nameKey && (row.ItemType === 9 || table === 'GatherObjects')) continue;
      const rowKey = `${table}:${row.ID}`;
      // Versions with an expiry date share the name of the plain one.
      if (nameKey && byNameKey.has(nameKey)) {
        byRow.set(rowKey, byNameKey.get(nameKey)!);
        continue;
      }
      const id = table === 'GatherObjects' ? Number(nameKey!.split('.')[1]) : row.ID;
      const text = textKeys.has(row[textField] as string) ? localize(row[textField] as string) : null;
      const item: Item = {
        key: `item:${id}`,
        id,
        slug: String(id),
        path: `/items/${id}`,
        name: nameKey ? localize(nameKey) : workingName(rowKey),
        description: isStub(text) ? null : text,
        category: TABLE_CATEGORY[table] ?? goodsCategory(id) ?? 'special',
        inGame: true,
        iconSrc: iconSrc(row.Icon) ?? iconSrc(ICON_FILE[row.Icon!]) ?? portraitSrc(table, row.ID),
        rareLevel: row.RareLevel ?? null,
        // What one of it is worth: EXP, Affinity for a gift.
        exp: row.ItemType === 3 ? row.RestoreNum ?? null : exp.get(row.ID) ?? null,
        affinity: row.ItemType === 11 ? row.RestoreNum ?? null : null,
        vigor: row.ItemType === 1 ? row.RestoreNum ?? null : null,
        provenance: { sourceFile: SOURCE_FILE, sourceTable: table, originalId: row.ID }
      };
      items.push(item);
      byRow.set(rowKey, item);
      if (nameKey) byNameKey.set(nameKey, item);
    }
  }

  // Names no table uses: content that is written but not in this version. A name
  // that is written more than once is listed once.
  const used = usedStrings(tables);
  const byName = new Map(items.filter((item) => item.name).map((item) => [item.name!.zh, item]));
  for (const nameKey of textKeys) {
    const [, prefix, number] = /^([A-Za-z]+)\.(\d+)$/.exec(nameKey) ?? [];
    if (!NAME_ONLY[prefix] || used.has(nameKey)) continue;
    const name = localize(nameKey);
    if (!name.zh || name.zh === '无') continue;
    if (byName.has(name.zh)) {
      byNameKey.set(nameKey, byName.get(name.zh)!);
      continue;
    }
    const [kind, textPrefix] = NAME_ONLY[prefix];
    const textKey = `${textPrefix}.${number}`;
    const text = textKeys.has(textKey) ? localize(textKey) : null;
    // Boxes have numbers of their own: 266 is a pack, not an Echo.
    const category = kind === 'box' ? null : goodsCategory(number);
    const item: Item = {
      key: `name:${number}`,
      id: Number(number),
      slug: number,
      path: `/items/${number}`,
      name,
      description: isStub(text) ? null : text,
      // The Notes and Echoes of characters who are not in the game yet.
      category: category === 'notes' || category === 'echo' ? category : kind,
      inGame: false,
      iconSrc: iconSrc(ITEM_ICON.get(Number(number))) ?? (kind === 'box' ? null : portraitSrc('Goods', Number(number))),
      rareLevel: null,
      exp: null,
      affinity: null,
      vigor: null,
      provenance: { sourceFile: 'StringCn_zh-Hans.textmap.json', originalId: nameKey }
    };
    items.push(item);
    byName.set(name.zh, item);
    byNameKey.set(nameKey, item);
  }

  const itemOf = (table: string | undefined, id: number | string | undefined) => byRow.get(`${table}:${id}`) ?? null;
  return {
    items,
    itemOf,
    itemNamed: (nameKey: string) => byNameKey.get(nameKey) ?? null,
    itemFor: (reward: Pick<Reward, 'Type' | 'ID'> | null | undefined) => itemOf(REWARD_TABLE[reward?.Type!], reward?.ID)
  };
}

type Dungeon = Build['resDungeons'][number];
/** The parts of systems.json that give items or take them. */
interface LinkedSystems {
  resDungeons: Dungeon[];
  shops: ReturnType<typeof buildShops>;
  gacha: Build['gachaBanners'];
  textBanners: Build['textBanners'];
  phone: ReturnType<typeof buildPhone>;
  expedition: { name: GameText | null };
  blockGame: { name: GameText | null };
}

/**
 * Fill `sources` and `uses` of every item and put the list in the order of its
 * groups. Both are lists of `{ kind, entries }`; an entry is a page (`name`, `path`,
 * picture) or, for a part of the game without entries of its own, a `way` the item
 * page has a label for.
 */
export function linkItems({ items, itemFor, itemOf, rewardItem, tables, stages, characters, tidemarks, enemies, recipes, systems }: Needs<'items' | 'itemFor' | 'itemOf' | 'rewardItem' | 'stages' | 'characters' | 'tidemarks' | 'enemies' | 'recipes'> & {
  tables: Partial<GameTables>;
  systems: LinkedSystems;
}) {
  const itemById = new Map(items.filter((item) => item.inGame).map((item) => [String(item.id), item]));
  const [cree, core, crystal, vigor] = [5, 6, 7, 8].map((id) => itemOf('Res', id));
  const links = new Map(items.map((item) => [item, { sources: new Map() as Groups, uses: new Map() as Groups }]));
  const add = (item: Item | null | undefined, side: 'sources' | 'uses', kind: string, entry: Entry) => {
    if (!item) return;
    const groups = links.get(item)![side];
    if (!groups.has(kind)) groups.set(kind, []);
    groups.get(kind)!.push(entry);
  };
  const page = ({ name, path, iconSrc = null, rareLevel = null }: Pick<PageRef, 'name' | 'path'> & Partial<PageRef>): PageRef => ({ name, path, iconSrc, rareLevel });
  /** One entry for a whole list of rewards: how much of the item all of them give. */
  const addTotals = (side: 'sources' | 'uses', kind: string, way: string, path: string | null, lists: (Reward | undefined)[][]) => {
    const totals = new Map<Item, number>();
    for (const reward of lists.flat(2)) {
      const item = reward && itemFor(reward);
      if (item) totals.set(item, (totals.get(item) ?? 0) + (reward.Num ?? 0));
    }
    for (const [item, num] of totals) add(item, side, kind, { way, path, num });
  };
  const rows = <T extends TableName>(table: T, keep: (row: GameTables[T][number]) => unknown = () => true) => ((tables[table] ?? []) as GameTables[T][number][]).filter(keep);
  const rewards = (list: { RewardList?: Reward[] }[]) => list.map((row) => row.RewardList ?? []);
  const boxes = (keep: (type: number) => boolean) => rewards(rows('ProgressBox', (row) => keep(row.Type)));

  // ---- Where from: again and again ----
  addTotals('sources', 'repeat', 'daily', '/tasks#tasks-daily', rewards(rows('TaskDaily')));
  addTotals('sources', 'repeat', 'dailyActivity', '/tasks#tasks-daily', boxes((type) => type === 1));
  addTotals('sources', 'repeat', 'weekly', '/tasks#tasks-weekly', rewards(rows('TaskWeekly')));
  addTotals('sources', 'repeat', 'weeklyActivity', '/tasks#tasks-weekly', boxes((type) => type === 3));
  const signIn = (type: number) => rows('LoginReward', (row) => row.Type === type).map((row) => [...(row.RegularRewardList ?? []), ...(row.ExtraRewardList ?? [])]);
  addTotals('sources', 'repeat', 'monthlyLogin', '/tasks#tasks-checkin', signIn(1));
  addTotals('sources', 'repeat', 'deckDaily', '/deck-battle#deck-rewards', rows('SdReward', (row) => row.Type <= 3).map((row) => row.Rewards));
  addTotals('sources', 'repeat', 'guildDonate', null, rewards(rows('UnionDonate', (row) => !row.Cost)));

  // ---- Where from: once ----
  addTotals('sources', 'once', 'main', '/tasks#tasks-main', rewards(rows('TaskMain')));
  addTotals('sources', 'once', 'novice', '/tasks#tasks-novice', [...rewards(rows('TaskNovice')), ...boxes((type) => type === 2)]);
  addTotals('sources', 'once', 'achievements', '/achievements', rewards(rows('TaskAchievement', (row) => row.Open !== 0)));
  addTotals('sources', 'once', 'chapterProgress', '/stages', boxes((type) => type > 300 && type < 400));
  addTotals('sources', 'once', 'abyss', '/abyss', boxes((type) => type === 1001));
  addTotals('sources', 'once', 'affinity', '/characters', rewards(rows('HobbyLevel')));
  addTotals('sources', 'once', 'noviceLogin', '/tasks#tasks-checkin', signIn(2));
  addTotals('sources', 'once', 'deckTutorial', '/deck-battle#deck-rewards', rows('SdReward', (row) => row.Type >= 10).map((row) => row.Rewards));
  addTotals('sources', 'once', 'starting', null, rows('PlayerInit').map((row) => [row.Reward]));

  // ---- Where from: stages, enemies in the field ----
  const itemByPath = new Map(items.map((item) => [item.path, item]));
  const floorDungeon = new Map(systems.resDungeons.flatMap((dungeon) => dungeon.stages.map((floor): [number, Dungeon] => [floor.id, dungeon])));
  /** One entry for all floors of a dungeon that give an item: every run on its own, first clears added up. */
  const floors = new Map<string, { entry: Required<Pick<Entry, 'num' | 'max' | 'chance'>> & Entry; given: Set<number> }>();
  /** "01–02, 04" for the floors that give an item. */
  const floorTag = (dungeon: Dungeon, given: Set<number>) => {
    const runs: { end: number; from: string | null; to: string | null }[] = [];
    dungeon.stages.forEach((floor, index) => {
      if (!given.has(floor.id)) return;
      if (runs.at(-1)?.end === index - 1) Object.assign(runs.at(-1)!, { end: index, to: floor.index });
      else runs.push({ end: index, from: floor.index, to: floor.index });
    });
    return runs.map(({ from, to }) => (from === to ? from : `${from}–${to}`)).join(', ');
  };
  for (const stage of stages) {
    const dungeon = floorDungeon.get(stage.id);
    for (const [kind, given] of [['stage', stage.rewards.first], ['dungeon', stage.rewards.repeat]] as const) {
      for (const { path, num, max = num, chance = 1 } of given) {
        const item = itemByPath.get(path!);
        if (!item) continue;
        const key = `${kind}|${dungeon?.id}|${item.key}`;
        const seen = dungeon && floors.get(key);
        if (!seen) {
          const entry = { ...page(stage), path: dungeon ? `/resource-dungeons#res-${dungeon.id}` : stage.path, tag: stage.stageIndex, num, max, chance };
          if (dungeon) floors.set(key, { entry, given: new Set([stage.id]) });
          add(item, 'sources', kind, entry);
          continue;
        }
        const { entry, given: onFloors } = seen;
        entry.tag = floorTag(dungeon!, onFloors.add(stage.id));
        [entry.num, entry.max] = kind === 'stage' ? [entry.num + num, entry.max + max] : [Math.min(entry.num, num), Math.max(entry.max, max)];
        if (chance !== entry.chance) [entry.chance, entry.chanceMax] = [Math.min(entry.chance, chance), Math.max(entry.chanceMax ?? entry.chance, chance)];
      }
    }
  }
  // Versions of one enemy (`copyOf`) count once, with the page of the first that drops something.
  for (const versions of Map.groupBy(enemies.filter((enemy) => enemy.drops.length), (enemy) => enemy.copyOf ?? enemy.id).values()) {
    const listed = new Set();
    for (const enemy of versions) {
      for (const { path, num, max = num, chance = 1 } of enemy.drops) {
        if (listed.has(path)) continue;
        listed.add(path);
        add(itemByPath.get(path!), 'sources', 'enemy', { ...page(enemy), num, max, chance });
      }
    }
  }

  // ---- Shops, recipes, boxes, recruiting ----
  for (const shop of systems.shops) {
    for (const offer of shop.items) {
      const path = `/shops#shop-${shop.id}`;
      const bought = itemById.get(String(offer.reward?.id));
      const paid = offer.cost ? itemById.get(String(offer.cost.id)) : null;
      // Outfits are sold for the same currencies but are no items.
      if (bought && bought.path === offer.reward!.path) {
        add(bought, 'sources', 'shop', { name: shop.name, path, num: offer.reward!.num, price: offer.cost && { ...page(offer.cost), num: offer.cost.num }, limit: offer.limit, cycle: shop.cycle });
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
    for (const reward of row.RewardList ?? []) add(itemFor(reward), 'sources', 'box', { ...page(box!), num: reward.Num });
  }
  for (const banner of [...systems.textBanners, ...systems.gacha]) {
    const entry = { name: banner.name, path: `/gacha#banner-${banner.id}`, iconSrc: null, rareLevel: null };
    if (banner.costItem) add(itemById.get(String(banner.costItem.id)), 'uses', 'recruit', { ...entry, num: banner.costItem.num });
    if (banner.costCrystal) add(crystal, 'uses', 'recruit', { ...entry, num: banner.costCrystal.num });
  }
  // Two shops exist only inside a mini-game, which sells through them.
  const GAME_SHOP: Record<number, [GameText | null, string]> = { 12: [systems.expedition.name, '/expedition'], 13: [systems.blockGame.name, '/piece-blocks'] };
  for (const row of rows('ShopRefreshPool', (offer) => GAME_SHOP[offer.ShopID])) {
    const [name, path] = GAME_SHOP[row.ShopID];
    add(itemFor(row.Reward), 'sources', 'shop', { name, path, num: row.Reward.Num, price: { ...page(itemFor(row.Deduct)!), num: row.Deduct.Num }, limit: row.PurchaseLimit ?? null, cycle: null });
  }
  add(core, 'sources', 'once', { way: 'topUp', path: '/top-up' });
  add(vigor, 'uses', 'general', { way: 'enterStages', path: '/stages' });

  // ---- Characters and Tidemarks ----
  const portrait = (row: Pick<PageRef, 'name' | 'path'> & { rareLevel: number | null; assets?: Character['assets'] }) => page({ ...row, iconSrc: row.assets?.avatarSrc ?? row.assets?.subAvatarSrc ?? null });
  const heroById = new Map(characters.map((hero) => [hero.id, hero]));
  const cardById = new Map(tidemarks.map((card) => [card.id, card]));
  const starCost = Map.groupBy(rows('HeroStar'), (row) => row.HeroID);
  /** Everything an upgrade path costs: [material, amount] pairs of all its steps. */
  const upgradeTotals = (upgrade: UpgradePlan) => {
    const totals = new Map<string | number, number>();
    const count = (pairs?: Cost[]) => {
      for (const [key, num] of pairs ?? []) totals.set(key, (totals.get(key) ?? 0) + num);
    };
    for (const [, cree, extra] of upgrade.levels) count([['cree', cree], ...(extra ?? [])]);
    for (const step of [...upgrade.breaks, ...upgrade.major, ...upgrade.minor]) count(step.cost);
    for (const skill of upgrade.skills) for (const cost of skill.costs) count(cost);
    return totals;
  };
  for (const hero of characters) {
    const totals = hero.upgrade ? upgradeTotals(hero.upgrade) : new Map<string | number, number>();
    for (const { DeductList } of starCost.get(hero.id) ?? []) for (const cost of DeductList ?? []) if (cost.Type === 2) totals.set(cost.ID, (totals.get(cost.ID) ?? 0) + cost.Num);
    for (const [key, num] of totals) if (num) add(key === 'cree' ? cree : itemById.get(String(key)), 'uses', 'character', { ...portrait(hero), num });
  }
  for (const card of tidemarks) {
    for (const [key, num] of card.upgrade ? upgradeTotals(card.upgrade) : []) if (num) add(key === 'cree' ? cree : itemById.get(String(key)), 'uses', 'tidemark', { ...portrait(card), num });
  }
  // Those without a table row: their Notes and Echo say whose they are, not how many it takes.
  const textItemById = new Map(items.map((item) => [item.id, item]));
  for (const hero of characters) if (!hero.raw) add(textItemById.get(Number(`21${hero.id}`)), 'uses', 'character', portrait(hero));
  for (const card of tidemarks) if (!card.raw) add(textItemById.get(Number(`26${String(card.id).slice(0, 4)}`)), 'uses', 'tidemark', portrait(card));
  // Drawing the same character or Tidemark again turns the copy into its Notes or Echo,
  // and once those are no longer needed into an exchange currency.
  for (const [id, copies] of Map.groupBy([...rows('Hero'), ...rows('SubCard')], (row) => row.DisassembleItem)) {
    const rarities = copies.map((row) => (heroById.get(row.ID) ?? cardById.get(row.ID))?.rareLevel).filter(Boolean);
    add(itemOf('Goods', id), 'sources', 'repeat', { way: 'spareCopies', path: '/gacha', num: copies[0].DisassembleItemNum, rarities: [...new Set(rarities)].sort() });
  }
  // Named only in the items' own SourceList, which gives no amounts.
  for (const row of rows('EquipMaterial')) add(itemById.get(String(row.ID)), 'sources', 'repeat', { way: 'dismantle', path: '/equipment' });
  add(itemOf('Goods', 390101), 'sources', 'repeat', { way: 'daily', path: '/tasks#tasks-daily' });
  add(itemOf('Goods', 390102), 'sources', 'repeat', { way: 'weekly', path: '/tasks#tasks-weekly' });
  for (const hero of rows('Hero')) if (hero.SameItemIDs && heroById.has(hero.ID)) add(itemById.get(String(hero.SameItemIDs)), 'sources', 'duplicate', portrait(heroById.get(hero.ID)!));
  for (const card of tidemarks) {
    for (const row of rows('SubCardBreak', (entry) => entry.SubCardID === card.id)) {
      for (const cost of row.DeductList ?? []) {
        const echo = itemFor(cost);
        if (echo?.category === 'echo' && !links.get(echo)!.sources.get('duplicate')?.some((entry) => entry.path === card.path)) add(echo, 'sources', 'duplicate', portrait(card));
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
    for (const heroId of gift.likedBy ?? []) if (heroById.has(heroId)) add(item, 'uses', 'gift', portrait(heroById.get(heroId)!));
  }
  const LIFE_SECTION: Record<number, string> = { 1: 'plants', 3: 'insects', 4: 'crops', 5: 'pests' };
  for (const row of rows('GatherObjects')) {
    const way = LIFE_SECTION[row.Type];
    add(itemOf('GatherObjects', row.ID), 'sources', 'repeat', { way, path: `/life#life-${way}` });
  }
  addTotals('uses', 'general', 'guildBuilding', null, rows('UnionBuildingLv').map((row) => row.DeductList ?? []));

  // Boxes let the player choose one of these.
  for (const row of rows('Box')) {
    const box = itemById.get(String(row.ID))!;
    box.choices = (row.RewardList ?? []).map((reward) => {
      if (reward.Type === 3) return { ...portrait(heroById.get(reward.ID)!), num: reward.Num };
      if (reward.Type === 8) return { ...portrait(cardById.get(reward.ID)!), num: reward.Num };
      return { ...page(rewardItem(reward)), num: reward.Num };
    });
  }

  const byAmount = (a: Entry, b: Entry) => (b.num ?? 0) - (a.num ?? 0);
  for (const [item, { sources, uses }] of links) {
    for (const kind of ['character', 'tidemark']) uses.get(kind)?.sort(byAmount);
    const groups = (map: Groups, order: string[]) => order.filter((kind) => map.has(kind)).map((kind) => ({ kind, entries: map.get(kind)! }));
    item.sources = groups(sources, ['repeat', 'dungeon', 'enemy', 'shop', 'recipe', 'box', 'duplicate', 'once', 'stage']);
    item.uses = groups(uses, ['general', 'recruit', 'character', 'tidemark', 'gift', 'recipe', 'shop']);
  }

  const place = (item: Item) => (item.inGame ? ITEM_CATEGORIES : NAME_ONLY_CATEGORIES).indexOf(item.category);
  items.sort((a, b) => Number(b.inGame) - Number(a.inGame) || place(a) - place(b) || a.id - b.id);
}

/** Old address → new address, for every item page the site has had. */
export function itemRedirects({ tables, dump, itemOf, itemNamed, tidemarks }: {
  tables: Partial<GameTables>;
  /** The names of the item dump. */
  dump: Build['itemRows'];
  itemOf: Build['itemOf'];
  itemNamed: ReturnType<typeof buildItems>['itemNamed'];
  tidemarks: { id: number }[];
}) {
  const redirects: Record<string, string> = {};
  const slug = (value: string) => String(value).toLowerCase();
  const ownPage: Partial<Record<TableName, (id: number) => string | undefined>> = {
    Equip: (id) => `/equipment/${id}`,
    SubCard: (id) => `/tidemarks/${id}`,
    Recipe: (id) => `/recipes/recipe-${id}`,
    ItemCompose: (id) => `/recipes/compose-${id}`,
    EquipMaterial: (id) => itemOf('Goods', id)?.path,
    SubCardMaterial: (id) => itemOf('Goods', id)?.path
  };
  for (const table of ['Goods', 'Res', 'Box', 'UnionGoods', ...Object.keys(ownPage)] as TableName[]) {
    for (const row of tables[table] ?? []) redirects[`/source-items/${slug(table)}-${row.ID}`] = ownPage[table]?.(row.ID) ?? itemOf(table, row.ID)?.path ?? '/items';
  }
  // Names in the item dump whose thing has a page elsewhere.
  const otherPage = new Map<string, string>([
    ...(tables.Equip ?? []).map((row) => [row.StringID, ownPage.Equip!(row.ID)!] as const),
    ...(tables.SubCard ?? []).map((row) => [row.Name, ownPage.SubCard!(row.ID)!] as const),
    ...(tables.Recipe ?? []).map((row) => [row.StringID, ownPage.Recipe!(row.ID)!] as const)
  ]);
  const cards = new Set(tidemarks.map((card) => String(card.id)));
  for (const { id, type } of dump) {
    const nameKey = `${type}.${id}`;
    const target =
      itemNamed(nameKey)?.path ??
      otherPage.get(nameKey) ??
      (cards.has(String(id)) ? `/tidemarks/${id}` : type === 'Exp' ? '/life' : '/items');
    redirects[`/items/itemdb-${id}-${slug(type)}`] = target;
  }
  return redirects;
}
