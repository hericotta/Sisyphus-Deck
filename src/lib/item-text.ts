import { t, tf, type Locale, type TranslationKey } from './i18n';
import { display, formatAmount, formatChance, formatNumber, rarityLabel } from './format';

/** Wording of the item pages: names of groups, ways to get an item, one line per entry. */

export type ItemSide = 'sources' | 'uses';

/** Parts of the game an item comes from or goes to that have no entries of their own. */
const WAYS: Record<string, TranslationKey> = {
  daily: 'items.way.daily',
  weekly: 'items.way.weekly',
  dailyActivity: 'rt.rec.dailyActivity',
  weeklyActivity: 'rt.rec.weeklyActivity',
  monthlyLogin: 'rt.rec.monthlyLogin',
  deckDaily: 'rt.rec.deckDaily',
  guildDonate: 'items.way.guildDonate',
  spareCopies: 'items.way.spareCopies',
  dismantle: 'items.way.dismantle',
  plants: 'life.plants',
  insects: 'life.insects',
  crops: 'life.crops',
  pests: 'life.pests',
  main: 'items.way.main',
  novice: 'rt.cat.novice',
  achievements: 'rt.cat.achievements',
  chapterProgress: 'rt.cat.chapterProgress',
  abyss: 'rt.cat.abyss',
  affinity: 'rt.cat.affinity',
  noviceLogin: 'rt.cat.noviceLogin',
  deckTutorial: 'items.way.deckTutorial',
  starting: 'rt.cat.starting',
  topUp: 'nav.topUp',
  enterStages: 'items.way.enterStages',
  levelCharacter: 'items.way.levelCharacter',
  levelTidemark: 'items.way.levelTidemark',
  enhanceEquipment: 'items.way.enhanceEquipment',
  chat: 'items.way.chat',
  guildBuilding: 'items.way.guildBuilding'
};

/** Shown for an entry without a picture. */
const ICONS: Record<string, string> = {
  repeat: 'clock',
  dungeon: 'calendar',
  enemy: 'monster',
  shop: 'cart',
  recipe: 'flask',
  box: 'gift',
  duplicate: 'users',
  once: 'gift',
  stage: 'pin',
  general: 'info',
  recruit: 'ticket',
  character: 'users',
  tidemark: 'cards',
  gift: 'users'
};

const SHOP_LIMITS: Record<string, TranslationKey> = {
  day: 'shop.limit.day',
  week: 'shop.limit.week',
  month: 'shop.limit.month',
  total: 'shop.limit.total'
};

export const itemCategoryLabel = (locale: Locale, category: string) => t(locale, `itemCat.${category}` as TranslationKey);

export const itemGroupLabel = (locale: Locale, side: ItemSide, kind: string) =>
  t(locale, `items.${side === 'sources' ? 'from' : 'for'}.${kind}` as TranslationKey);

/** What one of it gives when used up: EXP, or Affinity for a gift. */
export function itemWorth(locale: Locale, item: { exp?: number | null; affinity?: number | null; vigor?: number | null }): string {
  if (item.exp) return tf(locale, 'items.exp', { n: formatNumber(item.exp, locale) });
  if (item.affinity) return tf(locale, 'items.affinity', { n: formatNumber(item.affinity, locale) });
  if (item.vigor) return tf(locale, 'items.vigor', { n: formatNumber(item.vigor, locale) });
  return '';
}

/** Properties of the LinkTile that shows one source or use of an item. */
export function itemEntryTile(locale: Locale, side: ItemSide, kind: string, entry: any) {
  const text = (value: any) => display(value, locale).text ?? '';
  const number = (value: number) => formatNumber(value, locale);
  const details: string[] = [];
  if (entry.tag) details.push(entry.tag);
  if (entry.rarities?.length) details.push([...new Set([entry.rarities[0], entry.rarities.at(-1)])].map((level) => rarityLabel(level, locale)).join('–'));
  if (entry.chance < 1) details.push(`${t(locale, 'drops.chance')} ${[entry.chance, entry.chanceMax].filter(Boolean).map((chance) => formatChance(chance, locale)).join('–')}`);
  if (entry.group) details.push(text(entry.group));
  if (entry.shop) details.push(text(entry.shop));
  if (entry.price) details.push(`${number(entry.price.num)} ${text(entry.price.name)}`);
  if (entry.limit) details.push(tf(locale, SHOP_LIMITS[entry.cycle] ?? 'shop.limit.total', { n: entry.limit }));

  let amount: string | null = null;
  if (entry.num) amount = side === 'uses' && kind === 'shop' ? number(entry.num) : formatAmount(entry, locale);

  return {
    href: entry.path ?? null,
    title: entry.way ? t(locale, WAYS[entry.way]) : text(entry.name),
    subtitle: details.join(' · '),
    src: entry.iconSrc ?? null,
    icon: ICONS[kind],
    rarity: entry.rareLevel ?? null,
    amount
  };
}
