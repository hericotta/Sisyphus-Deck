/**
 * Suggestions while typing in a search box: records found by their name, in any language and
 * without accents, and a Japanese name by how it is read. The names come once from /api/names/<locale>; the search itself runs in the
 * browser. The search page looks through the full texts as well (#lib/server/data).
 */
import { foldSpoken, foldText, isSpelled } from './search-text';

/** Between equal matches: a character comes before the items and story lines that mention them. */
const TYPE_WEIGHT: Record<string, number> = { page: 10, character: 9, tidemark: 8, enemy: 7, equipment: 6, stage: 5, item: 4, recipe: 3, banner: 3, abyss: 2, guide: 2, card: 1, achievement: 1, task: 1 };

/** How well folded `names` answer a folded query; the words are assumed to occur somewhere. */
export function nameScore(type: string, names: string[], phrase: string, words: string[]): number {
  let score = TYPE_WEIGHT[type] ?? 0;
  if (names.some((name) => name === phrase)) score += 100;
  else if (names.some((name) => name.startsWith(phrase))) score += 60;
  else if (names.some((name) => name.includes(phrase))) score += 40;
  return score + 12 * words.filter((word) => names.some((name) => name.includes(word))).length;
}

/** As sent by the server: type, path, name, the names in other languages, R2 file name of the picture. */
export type NameRow = [type: string, path: string, name: string, others: string[], icon: string | 0];

export type Suggestion = { type: string; path: string; name: string; icon: string | null };
export type NameIndex = { entry: Suggestion; names: string[] }[];

export function nameIndex(rows: NameRow[], imageBase: string): NameIndex {
  return rows.map(([type, path, name, others, icon]) => ({
    entry: { type, path, name, icon: icon ? `${imageBase}/${icon}` : null },
    names: [name, ...others].map(foldText)
  }));
}

/** nameScore, or -1 if a word of the phrase is in none of the names. */
function match(type: string, names: string[], phrase: string): number {
  const words = phrase.split(/\s+/);
  return words.every((word) => names.some((name) => name.includes(word))) ? nameScore(type, names, phrase, words) : -1;
}

/** The best matches for what has been typed; records that would look the same are listed once. */
export function suggest(index: NameIndex, query: string, limit: number): Suggestion[] {
  const phrase = foldText(query).trim();
  if (!phrase) return [];
  const aloud = isSpelled(query) ? foldSpoken(query).trim() : null;
  const found = index
    .map(({ entry, names }, order) => {
      const written = match(entry.type, names, phrase);
      const read = aloud === null ? -1 : match(entry.type, [...names, foldSpoken(entry.name)], aloud);
      return { entry, order, score: Math.max(written, read) };
    })
    .filter(({ score }) => score >= 0)
    .sort((a, b) => b.score - a.score || a.order - b.order);
  const seen = new Set<string>();
  const out: Suggestion[] = [];
  for (const { entry } of found) {
    const look = `${entry.type}\n${entry.name}`;
    if (seen.has(look)) continue;
    seen.add(look);
    out.push(entry);
    if (out.length === limit) break;
  }
  return out;
}
