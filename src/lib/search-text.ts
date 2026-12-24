import type { Localized } from './format';
import { canReadAloud, spokenParts } from './ruby';

/**
 * Lower-case text without accents, so "thuy trieu" finds "Thủy Triều" and "елка" finds "ёлка". Hiragana becomes katakana, so
 * "ぜろ" finds "ゼロ", and keeps its voiced marks (か is not が); Chinese characters pass through unchanged.
 */
export function foldText(value: unknown): string {
  return String(value ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/(?![\u3099\u309a])\p{M}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/[ぁ-ゖ]/g, (kana) => String.fromCharCode(kana.charCodeAt(0) + 0x60));
}

/** Words typed in hiragana may spell a kanji: "せきこん" is 汐痕. Whoever types katakana means katakana. */
export const isSpelled = (query: string) => /[ぁ-ゖ]/.test(query) && canReadAloud();

/** `text` folded as it is read aloud: 汐痕図鑑 is セキコンズカン. */
export function foldSpoken(text: string): string {
  return foldText(spokenParts(text).map((part) => part.reading ?? part.text).join(''));
}

/** A text to look in, folded as it is written and, once somebody asks, as it is read. */
type Haystack = { text: string; folded: string; spoken?: string };

function matches(hay: Haystack, query: string): boolean {
  const words = query.trim().split(/\s+/).filter(Boolean);
  const written = words.map((word) => wordAt(hay.folded, foldText(word)) >= 0);
  if (!written.includes(false)) return true;
  if (!isSpelled(query)) return false;
  const spoken = (hay.spoken ??= foldSpoken(hay.text));
  return words.every((word, index) => written[index] || wordAt(spoken, foldSpoken(word)) >= 0);
}

/** True when every word of `query` begins a word of `text` (see wordAt), as written or as read; case and accents do not matter. */
export function matchesQuery(text: string, query: string): boolean {
  return matches({ text, folded: foldText(text) }, query);
}

/** matchesQuery for long rows that stay the same: `text` is asked for once a row, and its folded form kept. */
export function rowMatcher<Row extends object>(text: (row: Row) => string): (row: Row, query: string) => boolean {
  const known = new WeakMap<Row, Haystack>();
  return (row, query) => {
    let hay = known.get(row);
    if (!hay) {
      const written = text(row);
      known.set(row, (hay = { text: written, folded: foldText(written) }));
    }
    return matches(hay, query);
  };
}

/** The words of `text` that are read as a word of `query`, as they are written there: 汐痕 for "せきこん". */
export function writtenAs(text: string, query: string): string[] {
  if (!isSpelled(query)) return [];
  let spoken = '';
  /** Where each piece begins, read aloud and written. */
  const pieces: { at: number; from: number; to: number }[] = [];
  let from = 0;
  for (const part of spokenParts(text)) {
    // A reading stands for its word as a whole, other text for itself, letter by letter.
    for (const piece of part.reading === null ? part.text : [part.text]) {
      pieces.push({ at: spoken.length, from, to: from + piece.length });
      spoken += foldText(part.reading ?? piece);
      from += piece.length;
    }
  }
  const found = new Set<string>();
  for (const word of query.trim().split(/\s+/).map(foldSpoken)) {
    // One syllable is in every other word.
    if (word.length < 2) continue;
    let piece = 0;
    for (let at = spoken.indexOf(word); at >= 0; at = spoken.indexOf(word, at + word.length)) {
      while (pieces[piece + 1]?.at <= at) piece += 1;
      let last = piece;
      while (pieces[last + 1]?.at < at + word.length) last += 1;
      found.add(text.slice(pieces[piece].from, pieces[last].to));
    }
  }
  return [...found];
}

/**
 * What a list row can be found by: its visible fields (ID, names, descriptions,
 * related records) in one string for matchesQuery. Empty values are skipped,
 * never stringified.
 */
export function searchText(values: unknown[]): string {
  return values.filter(Boolean).join(' ');
}

/** A localized text in every language of the site, for searchText. */
export function everyLanguage(value: Localized | null | undefined): (string | null | undefined)[] {
  return value ? [value.zh, value.vi, value.en, value.ja, value.ru] : [];
}

/**
 * Where `word` begins a word of `folded`, from `start` on; -1 if nowhere. Without accents, "ot" is
 * in every "một" and "lượt", so in running text only the beginning of a word counts. Chinese and
 * Japanese have no spaces: there it counts anywhere.
 */
export function wordAt(folded: string, word: string, start = 0): number {
  const anywhere = /^[\p{Script=Han}\p{Script=Katakana}]/u.test(word);
  for (let at = folded.indexOf(word, start); at >= 0; at = folded.indexOf(word, at + 1)) {
    if (anywhere || at === 0 || !/[\p{L}\p{N}]/u.test(folded[at - 1])) return at;
  }
  return -1;
}

const foldPhrase = (query: string) => foldText(query).trim().replace(/\s+/g, ' ');

/** `text` folded, and where in it each unit of the folded text came from: folding makes it shorter or longer. */
function foldMap(text: string): { folded: string; from: number[] } {
  let folded = '';
  const from: number[] = [];
  let at = 0;
  for (const char of text) {
    const plain = foldText(char);
    folded += plain;
    for (let i = 0; i < plain.length; i++) from.push(at);
    at += char.length;
  }
  from.push(text.length);
  return { folded, from };
}

/** Of several lines, the one that fits `query` best: as typed, else without the accents, else with the most of its words. -1 without any. */
export function bestLine(lines: string[], query: string): number {
  const phrase = foldPhrase(query);
  if (!phrase) return -1;
  const words = phrase.split(' ');
  const typed = query.trim().toLowerCase();
  let best = -1;
  let most = 0;
  lines.forEach((line, index) => {
    const folded = foldText(line);
    const score = wordAt(folded, phrase) < 0 ? words.filter((word) => wordAt(folded, word) >= 0).length : words.length + (line.toLowerCase().includes(typed) ? 2 : 1);
    if (score > most) [best, most] = [index, score];
  });
  return best;
}

/** About `length` characters of `text`, moved along so that the first match of `query` is among them. */
export function cutAround(text: string, query: string, length: number): string {
  if (text.length <= length) return text;
  const phrase = foldPhrase(query);
  const { folded, from } = foldMap(text);
  const hits = [phrase, ...phrase.split(' ')].map((words) => (words ? wordAt(folded, words) : -1)).filter((at) => at >= 0);
  const hit = hits.length ? from[hits[0]] : 0;
  const lead = Math.floor(length / 3);
  let start = hit + lead < length ? 0 : Math.min(hit - lead, text.length - length);
  let end = Math.min(text.length, start + length);
  // Whole words, where the language has spaces.
  if (start > 0) start += /^\S{0,20}\s+/.exec(text.slice(start, hit))?.[0].length ?? 0;
  if (end < text.length) end -= /\s\S{0,20}$/.exec(text.slice(start, end))?.[0].length ?? 0;
  return `${start > 0 ? '…' : ''}${text.slice(start, end)}${end < text.length ? '…' : ''}`;
}

/**
 * `text` cut into pieces, with the words of `query` marked where they begin a word, or all of it
 * wherever it occurs if none does; case and accents do not matter. The pieces joined give `text` back.
 */
export function highlight(text: string, query: string): { text: string; hit: boolean }[] {
  const phrase = foldPhrase(query);
  if (!text || !phrase) return text ? [{ text, hit: false }] : [];
  const { folded, from } = foldMap(text);
  const marked = new Array<boolean>(text.length).fill(false);
  const mark = (word: string, find: (start: number) => number) => {
    for (let i = find(0); i >= 0; i = find(i + word.length)) marked.fill(true, from[i], from[i + word.length]);
  };
  for (const word of phrase.split(' ')) mark(word, (start) => wordAt(folded, word, start));
  if (!marked.includes(true)) mark(phrase, (start) => folded.indexOf(phrase, start));
  const pieces: { text: string; hit: boolean }[] = [];
  for (let start = 0, end = 1; end <= text.length; end++) {
    if (end < text.length && marked[end] === marked[start]) continue;
    pieces.push({ text: text.slice(start, end), hit: marked[start] });
    start = end;
  }
  return pieces;
}
