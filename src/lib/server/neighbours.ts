/** Default order of the character and Tidemark lists: rarity high to low, then newest first. */
export const byRarity = (a: any, b: any) => Number(b.rareLevel ?? 0) - Number(a.rareLevel ?? 0) || b.id - a.id;
export const byId = (a: any, b: any) => a.id - b.id;

export type Place = { at: number; of: number };
export type Neighbour = { path: string; name: any; index: string | null };

/** Where `id` stands in its list, from 1, for the counter ticket of a detail page. Without `order`
    the list is in its own order already. */
export function placeOf(list: any[], id: number, order: (a: any, b: any) => number = () => 0): Place | null {
  const at = list.slice().sort(order).findIndex((entry) => entry.id === id);
  return at < 0 ? null : { at: at + 1, of: list.length };
}

/** The records before and after `id` in the order of their list, for the links of a detail page. */
export function neighbours(list: any[], id: number, order: (a: any, b: any) => number): { previous: Neighbour | null; next: Neighbour | null } {
  const sorted = list.slice().sort(order);
  const at = sorted.findIndex((entry) => entry.id === id);
  const link = (entry: any) => (entry ? { path: entry.path, name: entry.name, index: entry.stageIndex ?? null } : null);
  return at < 0 ? { previous: null, next: null } : { previous: link(sorted[at - 1]), next: link(sorted[at + 1]) };
}
