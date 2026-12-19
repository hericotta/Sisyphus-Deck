import type { PageServerLoad } from './$types';
import { getSkills } from '#lib/server/data';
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
    item.description?.vi,
    item.description?.en,
    item.type
  ]);
}

export const load: PageServerLoad = localizedLoad(({ url, locals }) => {
  const q = (url.searchParams.get('q') ?? '').trim();
  const type = url.searchParams.get('type') ?? '';
  const ultimate = url.searchParams.get('ultimate') ?? '';
  const sort = url.searchParams.get('sort') ?? 'id';
  const all = getSkills();
  const types = [...new Set(all.map((item) => item.type).filter((value) => value !== null))].sort() as string[];

  let filtered = all.filter((item) => {
    if (q && !haystack(item).includes(q.toLowerCase())) return false;
    if (type && item.type !== type) return false;
    if (ultimate && String(Boolean(item.isUltimate)) !== ultimate) return false;
    return true;
  });
  filtered = filtered.slice().sort((a, b) => {
    if (sort === 'name') {
      return String(a.name?.[locals.locale] ?? a.name?.en ?? a.name?.zh ?? '').localeCompare(
        String(b.name?.[locals.locale] ?? b.name?.en ?? b.name?.zh ?? ''),
        locals.locale
      );
    }
    return a.id - b.id;
  });

  const page = paginate(filtered, url.searchParams.get('page'), 30);
  return {
    ...page,
    items: page.items.map((item) => ({
      id: item.id,
      path: item.path,
      name: item.name,
      description: item.description,
      dataName: item.dataName,
      type: item.type,
      cd: item.cd,
      isUltimate: item.isUltimate,
      iconSrc: item.iconSrc,
      heroCount: item.heroes?.length ?? 0
    })),
    baseUrl: `${url.pathname}${url.search}`,
    filters: { q, type, ultimate, sort },
    facets: { types },
    totalAll: all.length
  };
});
