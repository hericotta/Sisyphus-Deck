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
