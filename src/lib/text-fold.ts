/**
 * Lowercase and strip diacritics so "thuy trieu" matches "Thủy Triều".
 * Used by in-page filters; CJK text passes through unchanged.
 */
export function foldText(value: unknown): string {
  return String(value ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd');
}

/** True when every whitespace-separated token of `query` occurs in `haystack`. */
export function matchesQuery(haystack: string, query: string): boolean {
  const tokens = foldText(query).split(/\s+/).filter(Boolean);
  if (!tokens.length) return true;
  const text = foldText(haystack);
  return tokens.every((token) => text.includes(token));
}
