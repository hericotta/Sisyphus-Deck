/**
 * Join the defined parts of a search document into one lowercase haystack.
 *
 * Shared by the list route loaders so search normalization stays identical
 * everywhere. `filter(Boolean)` drops null/undefined/empty values (and `0`,
 * matching the original per-route implementations); `join` stringifies the
 * rest.
 */
export function searchText(parts: unknown[]): string {
  return parts.filter(Boolean).join(' ').toLowerCase();
}
