import fs from 'node:fs';
import path from 'node:path';
import { addressWords, domainPages, domains } from '#lib/domain';
import { t } from '#lib/i18n';
import { languageOptions } from '#lib/languages';
import { foldSpoken, foldText, isSpelled, wordAt } from '#lib/search-text';
import { nameScore } from '#lib/suggest';

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(process.cwd(), 'data', 'normalized');

const cache = new Map<string, unknown>();

function readJson<T>(file: string): T {
  if (!cache.has(file)) {
    let text: string;
    try {
      text = fs.readFileSync(file, 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException)?.code === 'ENOENT') {
        throw new Error(`Missing data file: ${file}. Run "npm run data:build" first.`);
      }
      throw error;
    }
    cache.set(file, JSON.parse(text));
  }
  return cache.get(file) as T;
}

function normalized<T>(name: string): T {
  return readJson<T>(path.join(DATA_DIR, name));
}

/** O(1) lookup by a key field, built once per data file. */
const indexCache = new Map<string, Map<string, any>>();
function lookup(name: string, list: any[], field: 'id' | 'slug', value: string | number): any | null {
  const cacheKey = `${name}:${field}`;
  let index = indexCache.get(cacheKey);
  if (!index) {
    index = new Map();
    for (const item of list) {
      const key = String(item?.[field]);
      if (!index.has(key)) index.set(key, item);
    }
    indexCache.set(cacheKey, index);
  }
  return index.get(String(value)) ?? null;
}

export function getMeta(): any {
  return normalized('meta.json');
}

export function getSystems(): any {
  return normalized('systems.json');
}

/**
 * Every character with what the lists show: see LIST_FIELDS in scripts/build-data.ts.
 * The rest of one is in getCharacter().
 */
export function getCharacters(): any[] {
  return normalized('split/characters.json');
}

export function getTidemarks(): any[] {
  return normalized('tidemarks.json');
}

export function getTidemark(id: string | number): any | null {
  return lookup('Tidemarks', getTidemarks(), 'id', id);
}

/** Characters, Tidemarks and enemies named in the textmap but not in this beta's tables. */
export function getUpcoming(): { characters: any[]; tidemarks: any[]; enemies: any[] } {
  return normalized('upcoming.json');
}

export function getUpcomingEntry(kind: 'characters' | 'tidemarks' | 'enemies', id: string | number): any | null {
  return getUpcoming()[kind].find((entry: any) => String(entry.id) === String(id)) ?? null;
}

/** Records put together from their list row and their own file, once each. */
const wholeRecords = new Map<any, any>();
function whole(row: any | null, file: () => string | null): any | null {
  if (!row) return null;
  if (!wholeRecords.has(row)) {
    const name = file();
    wholeRecords.set(row, name ? { ...row, ...normalized<any>(name) } : row);
  }
  return wholeRecords.get(row);
}

/** A character's row of the list, for a name, a picture or a link. */
export function getCharacterRow(id: string | number): any | null {
  return lookup('Characters', getCharacters(), 'id', id);
}

export function getCharacter(id: string | number): any | null {
  const row = getCharacterRow(id);
  return whole(row, () => `split/characters/${row.id}.json`);
}

export function getEquipment(): any[] {
  return normalized('equipment.json');
}

export function getEquipmentItem(id: string | number): any | null {
  return lookup('Equipment', getEquipment(), 'id', id);
}

export function getItems(): any[] {
  return normalized('items.json');
}

export function getItem(slug: string): any | null {
  return lookup('Items', getItems(), 'slug', slug);
}

/** Where the page at an address of older versions of the site is now. */
export function getRedirect(pathname: string): string | null {
  return normalized<Record<string, string>>('redirects.json')[pathname] ?? null;
}

export function getEnemies(): any[] {
  return normalized('enemies.json');
}

export function getEnemy(id: string | number): any | null {
  return lookup('Enemies', getEnemies(), 'id', id);
}

export function getRecipes(): any[] {
  return normalized('recipes.json');
}

export function getRecipe(slug: string): any | null {
  return lookup('Recipes', getRecipes(), 'slug', slug);
}

export function getStages(): any[] {
  return normalized('stages.json');
}

export function getStage(id: string | number): any | null {
  return lookup('Stages', getStages(), 'id', id);
}

/** Every story entry without its lines: `lineCount` says how many there are. */
export function getStory(): any[] {
  return normalized('split/story.json');
}

/** Every story entry with its lines, for searching in them. */
export function getStoryTexts(): any[] {
  return normalized('story.json');
}

export function getStoryEntry(slug: string): any | null {
  const row = lookup('Story', getStory(), 'slug', slug);
  return whole(row, () => (row.lineCount ? `split/story/${row.slug}.json` : null));
}

let materialKeys: Map<string, string> | null = null;

/** The key the upgrade planner counts an item by ("cree", "300003"), or null if no upgrade costs it. */
export function getMaterialKey(itemPath: string): string | null {
  materialKeys ??= new Map([...getCharacters(), ...getTidemarks()].flatMap(({ upgrade }) => Object.entries<any>(upgrade?.materials ?? {}).map(([key, item]) => [item.path, key] as [string, string])));
  return materialKeys.get(itemPath) ?? null;
}

export function getSearchIndex(): any[] {
  return normalized('search-index.json');
}

let searchDocs: any[] | null = null;

/** Everything /search looks through: the pages of the site by their name in the menu, then the index. */
export function getSearchDocs(): any[] {
  if (searchDocs) return searchDocs;
  const inEach = (key: Parameters<typeof t>[1]) => Object.fromEntries(languageOptions.map(({ code }) => [code, t(code, key)]));
  const pages = domains
    .filter((domain) => domain.id !== 'codex')
    .flatMap((domain) =>
      domainPages(domain).map((link) => {
        const name = inEach(link.labelKey);
        // The part of the menu it is in, where that has another name.
        const group = inEach(domain.labelKey);
        const snippet = Object.fromEntries(Object.entries(group).map(([code, label]) => [code, label === name[code] ? null : label]));
        return { key: `page:${link.href}`, type: 'page', path: link.href, name, snippet, icon: link.icon, iconSrc: null, text: name, alias: addressWords(link.href) };
      })
    );
  return (searchDocs = [...pages, ...getSearchIndex()]);
}

type SearchableDoc = {
  doc: any;
  /** Folded names in each language, and the words of a page's address. */
  names: string[];
  /** Folded names and full texts. */
  text: string;
  /** Both with the Japanese as it is read, made when the first words in hiragana ask for it. */
  spoken?: { names: string[]; text: string };
};

let searchableIndex: SearchableDoc[] | null = null;

function getSearchableIndex(): SearchableDoc[] {
  searchableIndex ??= getSearchDocs().map((doc) => ({
    doc,
    names: [...Object.values(doc.name as Record<string, string | null>), doc.alias].filter(Boolean).map((name) => foldText(name as string)),
    text: foldText(Object.values(doc.text).join('\n'))
  }));
  return searchableIndex;
}

/**
 * Search documents with every word of the query, in the name or at the beginning of words of the
 * text; best match first. Accents are optional: "nhan vat" finds "Nhân vật", and hiragana finds
 * the kanji that are read so: "せきこん" finds "汐痕".
 */
export function search(query: string): any[] {
  const phrase = foldText(query).trim();
  if (!phrase) return [];
  const typed = query.trim().toLowerCase();
  const aloud = isSpelled(query) ? foldSpoken(query).trim() : null;

  /** How well a document answers `words`, or -1 if it has not all of them. */
  const score = (doc: any, names: string[], text: string, words: string): number => {
    const tokens = words.split(/\s+/);
    if (!tokens.every((token) => names.some((name) => name.includes(token))) && !tokens.every((token) => wordAt(text, token) >= 0)) return -1;
    let points = nameScore(doc.type, names, words, tokens);
    // The words next to each other beat the same words scattered over a name; best of all with the accents as typed.
    if (tokens.length > 1 && wordAt(text, words) >= 0) points += 20 + 12 * tokens.length;
    if (Object.values<string>(doc.text).some((lines) => lines.toLowerCase().includes(typed))) points += 10;
    return points;
  };

  const results: Array<{ doc: any; score: number }> = [];
  for (const entry of getSearchableIndex()) {
    const { doc, names, text } = entry;
    let best = score(doc, names, text, phrase);
    if (aloud !== null) {
      entry.spoken ??= { names: [...names, foldSpoken(doc.name.ja ?? '')], text: `${text}\n${foldSpoken(doc.text.ja ?? '')}` };
      best = Math.max(best, score(doc, entry.spoken.names, entry.spoken.text, aloud));
    }
    if (best >= 0) results.push({ doc, score: best });
  }

  return results
    .sort((a, b) => b.score - a.score || String(a.doc.key).localeCompare(String(b.doc.key), 'en', { numeric: true }))
    .map((entry) => entry.doc);
}
