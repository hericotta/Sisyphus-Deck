import fs from 'node:fs';
import path from 'node:path';
import { foldText } from '#lib/search-text';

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

export function getCharacters(): any[] {
  return normalized('characters.json');
}

export function getTidemarks(): any[] {
  return normalized('tidemarks.json');
}

export function getTidemark(id: string | number): any | null {
  return lookup('Tidemarks', getTidemarks(), 'id', id);
}

/** Characters and Tidemarks named in the textmap but not in this beta's tables. */
export function getUpcoming(): { characters: any[]; tidemarks: any[] } {
  return normalized('upcoming.json');
}

export function getUpcomingEntry(kind: 'characters' | 'tidemarks', id: string | number): any | null {
  return getUpcoming()[kind].find((entry: any) => String(entry.id) === String(id)) ?? null;
}

export function getCharacter(id: string | number): any | null {
  return lookup('Characters', getCharacters(), 'id', id);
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

export function getStory(): any[] {
  return normalized('story.json');
}

export function getStoryEntry(slug: string): any | null {
  return lookup('Story', getStory(), 'slug', slug);
}

export function getSearchIndex(): any[] {
  return normalized('search-index.json');
}

export type SearchOptions = {
  type?: string;
  limit?: number;
};

type SearchableDoc = {
  doc: any;
  /** Folded names in each language. */
  names: string[];
  /** Folded names and full texts. */
  text: string;
};

/** Between equal matches: a character comes before the items and story lines that mention them. */
const SEARCH_TYPE_WEIGHT: Record<string, number> = { character: 9, tidemark: 8, enemy: 7, equipment: 6, stage: 5, item: 4, recipe: 3 };

let searchableIndex: SearchableDoc[] | null = null;

function getSearchableIndex(): SearchableDoc[] {
  searchableIndex ??= getSearchIndex().map((doc) => ({
    doc,
    names: Object.values(doc.name as Record<string, string | null>).filter(Boolean).map((name) => foldText(name as string)),
    text: foldText(doc.text)
  }));
  return searchableIndex;
}

/** Search documents with every word of the query, best match first. Accents are optional: "nhan vat" finds "Nhân vật". */
export function search(query: string, options: SearchOptions = {}): any[] {
  const phrase = foldText(query).trim();
  if (!phrase) return [];
  const tokens = phrase.split(/\s+/);
  const type = options.type?.trim();
  const limit = Math.min(Math.max(Number(options.limit) || 80, 1), 300);

  const results: Array<{ doc: any; score: number }> = [];
  for (const { doc, names, text } of getSearchableIndex()) {
    if (type && doc.type !== type) continue;
    if (!tokens.every((token) => text.includes(token))) continue;
    let score = SEARCH_TYPE_WEIGHT[doc.type] ?? 0;
    if (names.some((name) => name === phrase)) score += 100;
    else if (names.some((name) => name.startsWith(phrase))) score += 60;
    else if (names.some((name) => name.includes(phrase))) score += 40;
    score += 12 * tokens.filter((token) => names.some((name) => name.includes(token))).length;
    results.push({ doc, score });
  }

  return results
    .sort((a, b) => b.score - a.score || String(a.doc.key).localeCompare(String(b.doc.key), 'en', { numeric: true }))
    .slice(0, limit)
    .map((entry) => entry.doc);
}
