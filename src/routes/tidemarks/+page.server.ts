import type { PageServerLoad } from './$types';
import { getTidemarks, getUpcoming } from '#lib/server/data';
import { paginate } from '#lib/pagination';
import { searchText } from '#lib/search-text';
import { localizedLoad } from '#lib/server/locale-projection';

function haystack(card: any): string {
  return searchText([
    card.id,
    card.dataName,
    card.name?.zh,
    card.name?.vi,
    card.name?.en,
    card.description?.zh,
    card.description?.vi,
    card.story?.zh,
    card.story?.vi,
    card.hero?.id,
    card.hero?.name?.zh,
    card.hero?.name?.vi,
    card.hero?.name?.en
  ]);
}

export const load: PageServerLoad = localizedLoad(({ url, locals }) => {
  const q = (url.searchParams.get('q') ?? '').trim();
  const rare = url.searchParams.get('rare') ?? '';
  const hero = url.searchParams.get('hero') ?? '';
  // Default: rarity high → low, then newest id first.
  const sort = url.searchParams.get('sort') || 'rare';
  const all = getTidemarks();

  const rares = [...new Set(all.map((card) => card.rareLevel).filter((value) => value !== null))].sort((a, b) => Number(a) - Number(b));
  const heroMap = new Map();
  for (const card of all) {
    if (card.hero) heroMap.set(String(card.hero.id), card.hero);
  }
  const heroes = [...heroMap.values()].sort((a, b) => a.id - b.id);

  let filtered = all.filter((card) => {
    if (q && !haystack(card).includes(q.toLowerCase())) return false;
    if (rare && String(card.rareLevel) !== rare) return false;
    if (hero && String(card.hero?.id ?? '') !== hero) return false;
    return true;
  });

  filtered = filtered.slice().sort((a, b) => {
    if (sort === 'name') return String(a.name?.[locals.locale] ?? a.name?.en ?? a.name?.zh ?? '').localeCompare(String(b.name?.[locals.locale] ?? b.name?.en ?? b.name?.zh ?? ''), locals.locale);
    if (sort === 'hero') return Number(a.hero?.id ?? 0) - Number(b.hero?.id ?? 0) || b.id - a.id;
    if (sort === 'id') return b.id - a.id;
    return Number(b.rareLevel ?? 0) - Number(a.rareLevel ?? 0) || b.id - a.id;
    return a.id - b.id;
  });

  const page = paginate(filtered, url.searchParams.get('page'), 24);
  // Upcoming entries (named in the textmap, not in this beta) close the unfiltered list.
  const upcoming =
    !q && !rare && !hero && page.page >= page.totalPages
      ? getUpcoming().tidemarks.map((entry: any) => ({
          id: entry.id,
          path: entry.path,
          name: entry.name,
          src: entry.assets?.cardSrc ?? entry.assets?.staticSrc ?? entry.assets?.subStaticSrc ?? null
        }))
      : [];
  return {
    ...page,
    upcoming,
    items: page.items.map((card) => ({
      id: card.id,
      path: card.path,
      name: card.name,
      dataName: card.dataName,
      rareLevel: card.rareLevel,
      hero: card.hero,
      counts: card.counts,
      assets: { subCardSrc: card.assets?.subCardSrc ?? null, subStaticSrc: card.assets?.subStaticSrc ?? null, subAnimatedSrc: card.assets?.subAnimatedSrc ?? null }
    })),
    baseUrl: `${url.pathname}${url.search}`,
    filters: { q, rare, hero, sort },
    facets: { rares, heroes },
    totalAll: all.length
  };
});
