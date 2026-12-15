import type { PageServerLoad } from './$types';
import { getCharacters, getUpcoming } from '#lib/server/data';
import { paginate } from '#lib/pagination';
import { searchText } from '#lib/search-text';
import { localizedLoad } from '#lib/server/locale-projection';

function haystack(item: any): string {
  return searchText([
    item.id,
    item.dataName,
    item.name?.zh,
    item.name?.vi,
    item.name?.en,
    item.description?.zh,
    item.description?.vi
  ]);
}

export const load: PageServerLoad = localizedLoad(({ url, locals }) => {
  const q = (url.searchParams.get('q') ?? '').trim();
  const rarity = url.searchParams.get('rarity') ?? '';
  // Default: rarity high → low, then newest id first.
  const sort = url.searchParams.get('sort') || 'rarity';
  const role = url.searchParams.get('role') ?? '';
  const formation = url.searchParams.get('formation') ?? '';
  const all = getCharacters();
  const facetOf = (field: 'role' | 'formation') => {
    const byKey = new Map<string, any>();
    for (const item of all as any[]) {
      const entry = item[field];
      if (entry?.key && !byKey.has(entry.key)) byKey.set(entry.key, { key: entry.key, id: entry.id, name: entry.name });
    }
    return [...byKey.values()].sort((a, b) => a.id - b.id);
  };
  const facetRarities = [...new Set(all.map((item) => item.rareLevel).filter((value) => value !== null))].sort(
    (a, b) => Number(b) - Number(a)
  ) as number[];

  let filtered = all.filter((item) => {
    if (q && !haystack(item).includes(q.toLowerCase())) return false;
    if (rarity && String(item.rareLevel) !== rarity) return false;
    if (role && (item as any).role?.key !== role) return false;
    if (formation && (item as any).formation?.key !== formation) return false;
    return true;
  });

  filtered = filtered.slice().sort((a, b) => {
    if (sort === 'name') {
      return String(a.name?.[locals.locale] ?? a.name?.en ?? a.name?.zh ?? '').localeCompare(String(b.name?.[locals.locale] ?? b.name?.en ?? b.name?.zh ?? ''), locals.locale);
    }
    if (sort === 'id') return b.id - a.id;
    return (b.rareLevel ?? 0) - (a.rareLevel ?? 0) || b.id - a.id;
  });

  const page = paginate(filtered, url.searchParams.get('page'), 24);
  // Upcoming entries (named in the textmap, not in this beta) close the unfiltered list.
  const upcoming =
    !q && !rarity && !role && !formation && page.page >= page.totalPages
      ? getUpcoming().characters.map((entry: any) => ({
          id: entry.id,
          path: entry.path,
          name: entry.name,
          src: entry.assets?.cardSrc ?? entry.assets?.staticSrc ?? entry.assets?.subStaticSrc ?? null
        }))
      : [];
  return {
    ...page,
    upcoming,
    items: page.items.map((item) => ({
      id: item.id,
      path: item.path,
      name: item.name,
      description: item.description,
      dataName: item.dataName,
      rareLevel: item.rareLevel,
      role: (item as any).role ? { key: (item as any).role.key, name: (item as any).role.name } : null,
      formation: (item as any).formation ? { key: (item as any).formation.key, name: (item as any).formation.name } : null,
      counts: item.counts,
      // Only the R2 URLs the card needs: framed card art first, else the still.
      assets: {
        staticSrc: item.assets?.staticSrc ?? null,
        animatedSrc: item.assets?.animatedSrc ?? null,
        cardSrc: (item.assets as any)?.cardSrc ?? null,
        cardFrame: (item.assets as any)?.cardFrame ?? null
      }
    })),
    baseUrl: `${url.pathname}${url.search}`,
    filters: { q, rarity, sort, role, formation },
    facets: { rarities: facetRarities, roles: facetOf('role'), formations: facetOf('formation') },
    totalAll: all.length
  };
});
