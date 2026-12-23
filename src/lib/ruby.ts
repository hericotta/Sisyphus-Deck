import { createSubscriber } from 'svelte/reactivity';

/**
 * Readings above rare Japanese words (furigana).
 *
 * The texts are plain; what is read how stands in data/localization/ja/readings.json, one entry a
 * word: "躊躇《ちゅうちょ》", "微睡《まどろ》む", "汐痕《せきこん》". A reading belongs to the Chinese
 * characters right before it, or to those after a "｜": "敵｜襲来《しゅうらい》". Words are looked up
 * longest first, so a longer entry decides a word that is read differently there ("赤潮《あかしお》"
 * and "赤《あか》い"), and an entry without a reading keeps one away. Only the first of the same words
 * in a line gets its reading, as in print.
 *
 * The server registers the list when it starts; a browser loads it with the Japanese messages
 * (src/routes/+layout.ts), and no other language has any of this.
 *
 * search-readings.json has the words that are shown without a reading. It is for the search only
 * (#lib/search-text): "まほう" finds 魔法, though nobody needs to be told how that is read.
 */
export type RubyPart = { text: string; reading: string | null };

type Word = { word: string; parts: RubyPart[] };

const ENTRY = /｜?([\p{Script=Han}々〆ヶ]+)《([^》]+)》/gu;

/** The entry's text without its readings, and its pieces with them. */
export function parseReading(entry: string): Word {
  const parts: RubyPart[] = [];
  let end = 0;
  for (const found of entry.matchAll(ENTRY)) {
    if (found.index > end) parts.push({ text: entry.slice(end, found.index), reading: null });
    parts.push({ text: found[1], reading: found[2] });
    end = found.index + found[0].length;
  }
  if (end < entry.length) parts.push({ text: entry.slice(end), reading: null });
  return { word: parts.map((part) => part.text).join(''), parts };
}

type Lookup = Map<string, Word[]>;

/** Words by their first character, the longest first; of two entries for one word the later counts. */
function lookup(entries: Word[]): Lookup {
  const byFirst: Lookup = new Map();
  for (const word of new Map(entries.map((entry) => [entry.word, entry])).values()) {
    const list = byFirst.get(word.word[0]);
    if (list) list.push(word);
    else byFirst.set(word.word[0], [word]);
  }
  for (const list of byFirst.values()) list.sort((a, b) => b.word.length - a.word.length);
  return byFirst;
}

const wordAt = (words: Lookup, text: string, at: number) => words.get(text[at])?.find(({ word }) => text.startsWith(word, at));

let shown: Lookup | null = null;
let spoken: Lookup | null = null;

export function registerReadings(entries: string[]): void {
  shown = lookup(entries.map(parseReading));
}

/** The words of the search, on top of those registered as shown. */
export function registerSearchReadings(entries: string[]): void {
  const known = [...(shown?.values() ?? [])].flat().filter(({ parts }) => parts.some(({ reading }) => reading));
  spoken = lookup([...known, ...entries.map(parseReading)]);
}

/** Load the list in the browser, once. */
export async function loadReadings(): Promise<void> {
  if (!shown) registerReadings((await import('../../data/localization/ja/readings.json')).default.readings);
}

let loading = false;
/** A list on the page that is searched by reading looks again when the readings have arrived. */
const arrival = createSubscriber((update) => {
  if (spoken || loading) return;
  loading = true;
  import('../../data/localization/ja/search-readings.json')
    .then((list) => {
      registerSearchReadings(list.default.readings);
      update();
    })
    .catch(() => {}) // the search goes on without them
    .finally(() => (loading = false));
});

/** Whether texts can be searched by reading; in a browser that shows Japanese, the first question loads the list. */
export function canReadAloud(): boolean {
  if (!spoken && shown) arrival();
  return spoken !== null;
}

/** `text` in pieces, each word of kanji with its reading, wherever it stands. */
export function spokenParts(text: string): RubyPart[] {
  if (!spoken) return [{ text, reading: null }];
  const parts: RubyPart[] = [];
  let from = 0;
  for (let at = 0; at < text.length; ) {
    const word = wordAt(spoken, text, at);
    if (!word) {
      at += 1;
      continue;
    }
    if (from < at) parts.push({ text: text.slice(from, at), reading: null });
    parts.push(...word.parts);
    from = at += word.word.length;
  }
  if (from < text.length) parts.push({ text: text.slice(from), reading: null });
  return parts;
}

/** `text` in pieces, those with a reading apart; null if no word of it has one. */
export function rubyParts(text: string): RubyPart[] | null {
  if (!shown) return null;
  const parts: RubyPart[] = [];
  const known = new Set<Word>();
  let plain = '';
  let found = false;
  for (let at = 0; at < text.length; ) {
    if (text[at] === '\n') known.clear();
    const word = wordAt(shown, text, at);
    if (!word || known.has(word)) {
      const length = word?.word.length ?? 1;
      plain += text.slice(at, at + length);
      at += length;
      continue;
    }
    known.add(word);
    for (const part of word.parts) {
      if (part.reading === null) {
        plain += part.text;
        continue;
      }
      if (plain) parts.push({ text: plain, reading: null });
      plain = '';
      parts.push(part);
      found = true;
    }
    at += word.word.length;
  }
  if (!found) return null;
  if (plain) parts.push({ text: plain, reading: null });
  return parts;
}
