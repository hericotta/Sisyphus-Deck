import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(process.cwd(), 'data', 'normalized');
const TABLE_DIR = process.env.TABLE_DIR
  ? path.resolve(process.env.TABLE_DIR)
  : path.join(process.cwd(), 'data', 'source', 'game-tables', 'ScarletTide-ZeroEra-GameTables');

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

/**
 * Localized strings carry per-language source metadata (viSource, enSource,
 * translationSources) and a `translations` map that mostly repeats `vi`/`en`.
 * Pages never render that metadata, so it is dropped once at load time; only
 * translations that differ from the direct field are kept, which leaves
 * `display()` output unchanged while cutting page payloads by 30-50%.
 */
const SOURCE_FIELDS = new Set(['viSource', 'enSource', 'translationSources']);
function slimLocalized(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(slimLocalized);
  if (!value || typeof value !== 'object') return value;
  const record = value as Record<string, unknown>;
  const isLocalized = 'zh' in record && 'translations' in record;
  const out: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(record)) {
    if (isLocalized && SOURCE_FIELDS.has(key)) continue;
    if (isLocalized && key === 'translations') {
      const kept: Record<string, unknown> = {};
      for (const [lang, text] of Object.entries((child as Record<string, unknown>) ?? {})) {
        if (text !== record[lang]) kept[lang] = text;
      }
      if (Object.keys(kept).length) out[key] = kept;
      continue;
    }
    out[key] = slimLocalized(child);
  }
  return out;
}

// Keep full source fields (translation provenance) for these files instead of
// slimming them. The admin dashboard that once consumed localization.json was
// removed in the 2026-12-17 wave; the entry is kept for payload parity.
const KEEP_SOURCES = new Set(['localization.json', 'meta.json', 'tables-index.json', 'search-index.json']);
const slimCache = new Map<string, unknown>();

function normalized<T>(name: string): T {
  const raw = readJson<T>(path.join(DATA_DIR, name));
  if (KEEP_SOURCES.has(name)) return raw;
  if (!slimCache.has(name)) slimCache.set(name, slimLocalized(raw));
  return slimCache.get(name) as T;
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

export function getTablesIndex(): any[] {
  return normalized('tables-index.json');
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

export function getSourceItems(): any[] {
  return normalized('source-items.json');
}

export function getSourceItem(slug: string): any | null {
  return lookup('SourceItems', getSourceItems(), 'slug', slug);
}

export function getEnemies(): any[] {
  return normalized('enemies.json');
}

export function getEnemy(id: string | number): any | null {
  return lookup('Enemies', getEnemies(), 'id', id);
}

export function getBuffs(): any[] {
  return normalized('buffs.json');
}

export function getBuff(id: string | number): any | null {
  return lookup('Buffs', getBuffs(), 'id', id);
}

export function getDrops(): any[] {
  return normalized('drops.json');
}

export function getDrop(id: string | number): any | null {
  return lookup('Drops', getDrops(), 'id', id);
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

export function getSkills(): any[] {
  return normalized('skills.json');
}

export function getSkill(id: string | number): any | null {
  return lookup('Skills', getSkills(), 'id', id);
}

// Every collection now has a public section of its own.
const HIDDEN_SEARCH_TYPES = new Set<string>();
let publicSearchIndex: any[] | null = null;

export function getSearchIndex(): any[] {
  publicSearchIndex ??= normalized<any[]>('search-index.json').filter((doc) => !HIDDEN_SEARCH_TYPES.has(doc.type));
  return publicSearchIndex;
}

export function getLocalization(): any {
  return normalized('localization.json');
}

export function getTableMeta(name: string): any | null {
  return getTablesIndex().find((table) => table.name === name) ?? null; // small, rarely hit
}

export function getRawTable(name: string): { meta: any; rows: any[] } | null {
  const meta = getTableMeta(name);
  if (!meta || typeof meta.file !== 'string') return null;
  const tableDir = path.resolve(TABLE_DIR);
  const file = path.resolve(tableDir, meta.file);
  const relative = path.relative(tableDir, file);
  if (relative.startsWith('..') || path.isAbsolute(relative)) return null;
  return { meta, rows: readJson<any[]>(file) };
}

export type SearchOptions = {
  type?: string;
  limit?: number;
};

type SearchableDoc = {
  doc: any;
  title: string;
  titleVi: string;
  titleEn: string;
  subtitle: string;
  text: string;
};

let searchableIndex: SearchableDoc[] | null = null;

function getSearchableIndex(): SearchableDoc[] {
  if (!searchableIndex) {
    searchableIndex = getSearchIndex().map((doc) => ({
      doc,
      title: String(doc.title || '').toLowerCase(),
      titleVi: String(doc.titleVi || '').toLowerCase(),
      titleEn: String(doc.titleEn || '').toLowerCase(),
      subtitle: String(doc.subtitle || '').toLowerCase(),
      text: String(doc.text || '').toLowerCase()
    }));
  }
  return searchableIndex;
}

export function search(query: string, options: SearchOptions = {}): any[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const tokens = q.split(/\s+/).filter(Boolean);
  const type = options.type?.trim();
  const limit = Math.min(Math.max(Number(options.limit) || 80, 1), 300);

  const results: Array<{ doc: any; score: number }> = [];
  for (const entry of getSearchableIndex()) {
    const { doc, title, titleVi, titleEn, subtitle, text } = entry;
    if (type && doc.type !== type) continue;
    let score = 0;
    let matchedAll = true;
    for (const token of tokens) {
      const inTitle = title.includes(token);
      const inVi = titleVi.includes(token);
      const inEn = titleEn.includes(token);
      const inSubtitle = subtitle.includes(token);
      const inText = text.includes(token);
      if (!inTitle && !inVi && !inEn && !inSubtitle && !inText) {
        matchedAll = false;
        break;
      }
      if (inTitle) score += 14;
      if (inVi) score += 12;
      if (inEn) score += 12;
      if (inSubtitle) score += 5;
      if (inText) score += 1;
      if (title === token || titleVi === token || titleEn === token) score += 30;
    }
    if (!matchedAll) continue;
    results.push({ doc, score });
  }

  return results
    .sort((a, b) => b.score - a.score || String(a.doc.title).localeCompare(String(b.doc.title), 'zh-Hans'))
    .slice(0, limit)
    .map((entry) => entry.doc);
}
