import type { PageServerLoad } from './$types';
import { getEnemies, getUpcoming } from '#lib/server/data';
import { paginate } from '#lib/pagination';
import { everyLanguage, matchesQuery, searchText } from '#lib/search-text';
import { localizedLoad } from '#lib/server/locale-projection';

function haystack(item: any): string {
  return searchText([item.id, ...everyLanguage(item.name), ...everyLanguage(item.description)]);
}

export const load: PageServerLoad = localizedLoad(({ url, locals }) => {
  const q = (url.searchParams.get('q') ?? '').trim();
  const rating = url.searchParams.get('rating') ?? '';
  const role = url.searchParams.get('role') ?? '';
  const sort = url.searchParams.get('sort') ?? 'id';
  // Tutorial, idle-map and dungeon versions are listed on the original's page.
  const all = getEnemies().filter((item) => !item.copyOf);
  const ratings = [...new Set(all.map((item) => item.rating).filter((value) => value !== null))].sort((a, b) => Number(a) - Number(b)) as number[];
  const roles = [...new Map(all.filter((item) => item.role).map((item) => [item.role.key, { key: item.role.key, name: item.role.name }])).values()];

  let filtered = all.filter((item) => {
    if (q && !matchesQuery(haystack(item), q)) return false;
    if (rating && String(item.rating) !== rating) return false;
    if (role && item.role?.key !== role) return false;
    return true;
  });
  filtered = filtered.slice().sort((a, b) => {
    if (sort === 'name') return String(a.name?.[locals.locale] ?? a.name?.en ?? a.name?.zh ?? '').localeCompare(String(b.name?.[locals.locale] ?? b.name?.en ?? b.name?.zh ?? ''), locals.locale);
    if (sort === 'rating') return (b.rating ?? 0) - (a.rating ?? 0) || a.id - b.id;
    return a.id - b.id;
  });

  const page = paginate(filtered, url.searchParams.get('page'), 36);
  // Enemies the textmap describes and no table holds yet close the unfiltered list.
  const upcoming =
    !q && !rating && !role && page.page >= page.totalPages
      ? getUpcoming().enemies.map(({ id, path, name, description }: any) => ({ id, path, name, description }))
      : [];
  return {
    ...page,
    upcoming,
    items: page.items.map((item) => ({
      id: item.id,
      path: item.path,
      name: item.name,
      iconSrc: item.iconSrc,
      rating: item.rating,
      role: item.role?.name ?? null
    })),
    baseUrl: `${url.pathname}${url.search}`,
    filters: { q, rating, role, sort },
    facets: { ratings, roles },
    totalAll: all.length
  };
});
