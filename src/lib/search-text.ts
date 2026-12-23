import type { Localized } from './format';

/**
 * Lower-case text without accents, so "thuy trieu" finds "Thủy Triều". Hiragana becomes katakana, so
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

/** True when every word of `query` begins a word of `text` (see wordAt); case and accents do not matter. */
export function matchesQuery(text: string, query: string): boolean {
  const words = foldText(query).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const folded = foldText(text);
  return words.every((word) => wordAt(folded, word) >= 0);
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
  return value ? [value.zh, value.vi, value.en, value.ja] : [];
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
