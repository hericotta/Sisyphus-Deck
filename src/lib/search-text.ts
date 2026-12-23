/** Lower-case text without accents, so "thuy trieu" finds "Thủy Triều". CJK text passes through unchanged. */
export function foldText(value: unknown): string {
  return String(value ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd');
}

/** True when every word of `query` occurs in `text`; case and accents do not matter. */
export function matchesQuery(text: string, query: string): boolean {
  const words = foldText(query).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const folded = foldText(text);
  return words.every((word) => folded.includes(word));
}

/**
 * What a list row can be found by: its visible fields (ID, names, descriptions,
 * related records) in one string for matchesQuery. Empty values are skipped,
 * never stringified.
 */
export function searchText(values: unknown[]): string {
  return values.filter(Boolean).join(' ');
}

/**
 * `text` cut into pieces, with the words of `query` marked wherever they occur; as in
 * matchesQuery, case and accents do not matter. The pieces joined give `text` back.
 */
export function highlight(text: string, query: string): { text: string; hit: boolean }[] {
  const words = foldText(query).split(/\s+/).filter(Boolean);
  if (!text || !words.length) return text ? [{ text, hit: false }] : [];
  // The folded text is shorter or longer than the original: remember where each unit came from.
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

  const marked = new Array<boolean>(text.length).fill(false);
  for (const word of words) {
    for (let i = folded.indexOf(word); i >= 0; i = folded.indexOf(word, i + word.length)) {
      marked.fill(true, from[i], from[i + word.length]);
    }
  }
  const pieces: { text: string; hit: boolean }[] = [];
  for (let start = 0, end = 1; end <= text.length; end++) {
    if (end < text.length && marked[end] === marked[start]) continue;
    pieces.push({ text: text.slice(start, end), hit: marked[start] });
    start = end;
  }
  return pieces;
}
