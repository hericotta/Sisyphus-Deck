/**
 * Documents behind /search: one for every page about a game record, and one for every banner,
 * card, achievement, mission, guide topic and Abyss entry, which are parts of a page. The path of
 * those names the part (`/achievements#achievement-1071`); the page opens it (#lib/named-entry).
 *
 * A document holds what a result shows (name, excerpt and picture, in each
 * language) and `text`, the words it is found by: names and full texts, one per
 * line and by language, and the ID under `any`. The designers' comments and table
 * names are in neither: they are internal notes, and matching on them gave results
 * nobody could explain.
 */
import { plainText } from './localized.ts';
import type { Needs, Src, StoryEntry, Text } from './types.ts';

const LOCALES = ['zh', 'vi', 'en', 'ja', 'ru'] as const;
type MaybeText = Text | null | undefined;
type PerLocale = Record<(typeof LOCALES)[number], string | null>;
const EXCERPT_LENGTH = 220;

const squeeze = (value: unknown) => String(value ?? '').replace(/\s+/g, ' ').trim();
const perLocale = (value: MaybeText, fn: (text: string) => string) => Object.fromEntries(LOCALES.map((locale) => [locale, fn(squeeze(value?.[locale])) || null])) as PerLocale;

function excerpt(value: MaybeText) {
  const cut = perLocale(value, (text) => (text.length > EXCERPT_LENGTH ? `${text.slice(0, EXCERPT_LENGTH).replace(/\s\S{0,20}$/, '')}…` : text));
  return LOCALES.some((locale) => cut[locale]) ? cut : null;
}

/** What a document is made of; `words` are more texts, and the IDs and numbers it is found by. */
interface Source { name: MaybeText; excerptOf?: MaybeText; iconSrc?: Src; words?: (MaybeText | string | number)[] }

function createDoc(type: string, key: number | string, path: string | null, { name, excerptOf = null, iconSrc = null, words = [] }: Source) {
  const all = [name, excerptOf, ...words];
  const isText = (value: Source['words'] extends (infer W)[] | undefined ? W : never): value is Text => value !== null && typeof value === 'object';
  const lines = (values: unknown[]) => [...new Set(values.map(squeeze).filter(Boolean))].join('\n');
  return {
    key: `${type}:${key}`,
    type,
    path,
    name: perLocale(name, (text) => text),
    snippet: excerpt(excerptOf),
    iconSrc,
    text: {
      ...Object.fromEntries(LOCALES.map((locale) => [locale, lines(all.filter(isText).map((value) => plainText(value[locale], locale)))])),
      any: lines(all.filter((value) => !isText(value)))
    }
  };
}

interface Entry { id: number | string; name: MaybeText; description?: MaybeText; iconSrc?: Src }
/** The parts of systems.json with entries to find. */
interface Systems {
  achievements: { name: MaybeText; entries: { id: number | string; title: MaybeText; description: MaybeText }[] }[];
  tasks: Record<string, { id: number | string; title: MaybeText; description: MaybeText }[]>;
  gacha: (Entry & { featured: { name: MaybeText }[] })[];
  textBanners: (Entry & { group: MaybeText })[];
  limitedBanners: { kinds: MaybeText[]; name: MaybeText; text: MaybeText };
  sdeck: {
    units: (Entry & { role: MaybeText; brief: MaybeText | ''; rules: MaybeText | Record<string, string>; tip: MaybeText; flavor: MaybeText })[];
    commanders: (Entry & { tag: MaybeText })[];
    events: Entry[];
  };
  guides: { id: string; title: MaybeText; groups: { id: string; title: MaybeText; items: { title: MaybeText; text: MaybeText }[] }[] }[];
  abyss: {
    routes: {
      id: number | string; path: string; name: MaybeText; description: MaybeText; detail: MaybeText;
      rules: { title: MaybeText; text: MaybeText }[];
      courses: MaybeText[];
      supplies: { name: MaybeText; options: { name: MaybeText; effect: MaybeText }[] }[];
      tower: { buffs: (Entry & { effect: MaybeText })[] } | null;
      seasons: { id: number | string; path: string; name: MaybeText; description: MaybeText }[];
    }[];
    upgrades: { id: number | string; name: MaybeText; effect: MaybeText }[];
  };
}

/** A guide text as its page shows it: without the game's text styles, and X for a number it leaves open. */
const plainRules = (value: MaybeText) =>
  value && ({ ...value, ...perLocale(value, (text) => text.replace(/<\/?(b|i|u|size|color)(=[^>]*)?>/gi, '').replace(/\{\d+\}/g, 'X')) } as Text);

export function buildSearchIndex(data: Needs<'characters' | 'tidemarks' | 'upcoming' | 'equipment' | 'items' | 'enemies' | 'stages' | 'recipes'> & { story: StoryEntry[]; systems: Systems }) {
  const docs: ReturnType<typeof createDoc>[] = [];
  // Placeholder rows the game ships without any text have nothing to show in a result.
  const add = (...args: Parameters<typeof createDoc>) => {
    const doc = createDoc(...args);
    if (doc.name.zh || doc.snippet) docs.push(doc);
  };

  for (const row of data.characters) {
    add('character', row.id, row.path, {
      name: row.name,
      excerptOf: row.description,
      iconSrc: row.assets?.avatarSrc,
      words: [row.id, row.role?.name, row.damage?.name, row.formation?.name, ...row.profile.map((line) => line.value), row.story, ...row.storyChapters.map((chapter) => chapter.text)]
    });
  }
  for (const row of data.tidemarks) {
    add('tidemark', row.id, row.path, { name: row.name, excerptOf: row.description, iconSrc: row.assets?.subAvatarSrc, words: [row.id, row.hero?.name, row.story] });
  }
  for (const row of [...data.upcoming.characters, ...data.upcoming.tidemarks]) {
    add(row.kind, row.id, row.path, { name: row.name, excerptOf: row.description ?? row.story, iconSrc: row.assets?.avatarSrc, words: [row.id, row.story] });
  }
  for (const row of data.upcoming.enemies) {
    add('enemy', row.id, row.path, { name: row.name, excerptOf: row.description, words: [row.id] });
  }
  for (const row of data.equipment) {
    add('equipment', row.id, row.path, { name: row.name, excerptOf: row.description, iconSrc: row.iconSrc, words: [row.id, row.suit?.name] });
  }
  for (const row of data.items) {
    add('item', row.key, row.path, { name: row.name, excerptOf: row.description, iconSrc: row.iconSrc, words: [row.id] });
  }
  // The other versions of an enemy are linked from the original's page.
  for (const row of data.enemies.filter((enemy) => !enemy.copyOf)) {
    add('enemy', row.id, row.path, { name: row.name, excerptOf: row.description, iconSrc: row.iconSrc, words: [row.id] });
  }
  for (const row of data.stages) {
    const { number, name: chapter } = row.chapter ?? {};
    add('stage', row.id, row.path, { name: row.name, excerptOf: row.description, words: [row.stageIndex, number, chapter, ...row.monsters.map((monster) => monster.name)] });
  }
  for (const row of data.recipes) {
    add('recipe', `${row.kind}:${row.id}`, row.path, { name: row.name, excerptOf: row.description, iconSrc: row.iconSrc, words: [row.id] });
  }
  for (const row of data.story) {
    add('story', `${row.kind}:${row.id}`, row.path, {
      name: row.titleValue,
      excerptOf: row.textValue,
      iconSrc: row.heroes[0]?.iconSrc,
      words: [...row.heroes.map((hero) => hero.name), ...row.lines.map((line) => line.textValue ?? { zh: line.text })]
    });
  }

  const { achievements, tasks, gacha, textBanners, limitedBanners, sdeck, guides, abyss } = data.systems;
  for (const row of textBanners) {
    add('banner', row.id, `/gacha#banner-${row.id}`, { name: row.name, excerptOf: row.description, words: [row.group] });
  }
  add('banner', 'limited', '/gacha#banner-limited', { name: limitedBanners.name, excerptOf: limitedBanners.text, words: limitedBanners.kinds });
  for (const row of gacha) {
    add('banner', row.id, `/gacha#banner-${row.id}`, { name: row.name, excerptOf: row.description, words: row.featured.map((member) => member.name) });
  }
  for (const row of sdeck.units) {
    add('card', row.id, `/deck-battle#card-${row.id}`, { name: row.name, excerptOf: row.brief || (row.rules as MaybeText), iconSrc: row.iconSrc, words: [row.role, row.rules as MaybeText, row.tip, row.flavor] });
  }
  for (const row of sdeck.commanders) {
    add('card', `command-${row.id}`, `/deck-battle#command-${row.id}`, { name: row.name, excerptOf: row.description, iconSrc: row.iconSrc, words: [row.tag] });
  }
  for (const row of sdeck.events) {
    add('card', `event-${row.id}`, `/deck-battle#event-${row.id}`, { name: row.name, excerptOf: row.description, iconSrc: row.iconSrc });
  }
  for (const route of abyss.routes) {
    add('abyss', route.id, route.path, {
      name: route.name,
      excerptOf: route.description,
      words: [
        route.detail,
        ...route.rules.flatMap((rule) => [rule.title, rule.text]),
        ...route.courses,
        ...route.supplies.flatMap((group) => [group.name, ...group.options.flatMap((option) => [option.name, option.effect])])
      ]
    });
    for (const season of route.seasons) add('abyss', `season-${season.id}`, season.path, { name: season.name ?? route.name, excerptOf: season.description });
    for (const buff of route.tower?.buffs ?? []) {
      add('abyss', `support-${buff.id}`, `${route.path}#support-${buff.id}`, { name: buff.name, excerptOf: buff.description, iconSrc: buff.iconSrc, words: [buff.effect] });
    }
  }
  for (const row of abyss.upgrades) {
    add('abyss', `upgrade-${row.id}`, `/abyss#upgrade-${row.id}`, { name: row.name, excerptOf: row.effect });
  }
  for (const group of achievements) {
    for (const row of group.entries) {
      add('achievement', row.id, `/achievements#achievement-${row.id}`, { name: row.title, excerptOf: row.description, words: [group.name] });
    }
  }
  for (const [kind, rows] of Object.entries(tasks)) {
    // Each kind counts its missions from 1.
    for (const row of rows) add('task', `${kind}-${row.id}`, `/tasks#task-${kind}-${row.id}`, { name: row.title, excerptOf: row.description });
  }
  for (const category of guides) {
    for (const group of category.groups) {
      const texts = group.items.flatMap((item) => [plainRules(item.title), plainRules(item.text)]);
      add('guide', `${category.id}-${group.id}`, `/guide#topic-${category.id}-${group.id}`, { name: group.title, excerptOf: plainRules(group.items[0]?.text), words: [category.title, ...texts] });
    }
  }
  return docs;
}
