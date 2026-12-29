/**
 * Documents behind /search: one for every page about a game record.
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

export function buildSearchIndex(data: Needs<'characters' | 'tidemarks' | 'upcoming' | 'equipment' | 'items' | 'enemies' | 'stages' | 'buffs' | 'recipes'> & { story: StoryEntry[] }) {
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
  // Only the Abyss support buffs are on a page (/abyss).
  for (const row of data.buffs.filter((buff) => buff.path)) {
    add('buff', row.id, row.path, { name: row.name, excerptOf: row.description, words: [row.effect] });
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
  return docs;
}
