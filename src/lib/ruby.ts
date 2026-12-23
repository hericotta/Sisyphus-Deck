/**
 * Readings above rare Japanese words (furigana).
 *
 * The texts are plain; what is read how stands in data/localization/ja/readings.json, one entry a
 * word: "躊躇《ちゅうちょ》", "微睡《まどろ》む", "汐痕《せきこん》". A reading belongs to the Chinese
 * characters right before it, or to those after a "｜": "敵｜襲来《しゅうらい》". Words are looked up longest first, so a longer entry decides a word
 * that is read differently there ("赤潮《あかしお》" and "赤《あか》い"), and an entry without a
 * reading keeps one away. Only the first of the same words in a line gets its reading, as in print.
 *
 * The server registers the list when it starts; a browser loads it with the Japanese messages
 * (src/routes/+layout.ts), and no other language has any of this.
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

let byFirst: Map<string, Word[]> | null = null;

export function registerReadings(entries: string[]): void {
  byFirst = new Map();
  for (const entry of entries) {
    const word = parseReading(entry);
    const first = word.word[0];
    const list = byFirst.get(first);
    if (list) list.push(word);
    else byFirst.set(first, [word]);
  }
  for (const list of byFirst.values()) list.sort((a, b) => b.word.length - a.word.length);
}

/** Load the list in the browser, once. */
export async function loadReadings(): Promise<void> {
  if (!byFirst) registerReadings((await import('../../data/localization/ja/readings.json')).default.readings);
}

/** `text` in pieces, those with a reading apart; null if no word of it has one. */
export function rubyParts(text: string): RubyPart[] | null {
  if (!byFirst) return null;
  const parts: RubyPart[] = [];
  const known = new Set<Word>();
  let plain = '';
  let found = false;
  for (let at = 0; at < text.length; ) {
    if (text[at] === '\n') known.clear();
    const word = byFirst.get(text[at])?.find((candidate) => text.startsWith(candidate.word, at));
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
