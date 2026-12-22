import type { PageServerLoad } from './$types';
import { getItems, getSourceItems } from '#lib/server/data';
import { paginate } from '#lib/pagination';
import { matchesQuery, searchText } from '#lib/search-text';
import { localizedLoad } from '#lib/server/locale-projection';

function itemHaystack(item: any): string {
  return searchText([item.id, item.name?.zh, item.name?.vi, item.name?.en, item.description?.zh, item.description?.vi, item.description?.en]);
}
function sourceHaystack(item: any): string {
  return searchText([item.sourceId, item.names?.zh, item.names?.vi, item.names?.en, item.description?.zh, item.description?.vi, item.description?.en]);
}

/** The page shows a tile per item: name, type, icon and rarity. */
function tiles(page: ReturnType<typeof paginate<any>>) {
  return {
    ...page,
    items: page.items.map((item) => ({
      path: item.path,
      name: item.names ?? item.name,
      type: item.type ?? (item.itemType ? String(item.itemType) : null),
      iconSrc: item.iconSrc ?? null,
      rareLevel: item.rareLevel || null
    }))
  };
}

export const load: PageServerLoad = localizedLoad(({ url, locals }) => {
  const tab = url.searchParams.get('tab') === 'source' ? 'source' : 'itemdb';
  const q = (url.searchParams.get('q') ?? '').trim();
  const type = url.searchParams.get('type') ?? '';
  const table = url.searchParams.get('table') ?? '';
  const sort = url.searchParams.get('sort') ?? 'id';
  const items = getItems();
  const sourceItems = getSourceItems();

  if (tab === 'source') {
    let filtered = sourceItems.filter((item) => {
      if (q && !matchesQuery(sourceHaystack(item), q)) return false;
      if (table && item.sourceTable !== table) return false;
      return true;
    });
    filtered = filtered.slice().sort((a, b) => {
      if (sort === 'name') return String(a.names?.[locals.locale] ?? a.name).localeCompare(String(b.names?.[locals.locale] ?? b.name), locals.locale);
      if (sort === 'table') return a.sourceTable.localeCompare(b.sourceTable) || Number(a.sourceId) - Number(b.sourceId);
      return Number(a.sourceId) - Number(b.sourceId) || a.sourceTable.localeCompare(b.sourceTable);
    });
    return {
      tab,
      ...tiles(paginate(filtered, url.searchParams.get('page'), 40)),
      baseUrl: `${url.pathname}${url.search}`,
      filters: { q, type, table, sort },
      facets: {
        types: [...new Set(items.map((item) => item.type).filter(Boolean))].sort() as string[],
        tables: [...new Set(sourceItems.map((item) => item.sourceTable))].sort() as string[]
      },
      totalAll: sourceItems.length,
      itemCount: items.length
    };
  }

  let filtered = items.filter((item) => {
    if (q && !matchesQuery(itemHaystack(item), q)) return false;
    if (type && item.type !== type) return false;
    return true;
  });
  filtered = filtered.slice().sort((a, b) => {
    if (sort === 'name') return String(a.name?.[locals.locale] ?? a.name?.en ?? a.name?.zh ?? '').localeCompare(String(b.name?.[locals.locale] ?? b.name?.en ?? b.name?.zh ?? ''), locals.locale);
    if (sort === 'type') return String(a.type).localeCompare(String(b.type)) || Number(a.id) - Number(b.id);
    return Number(a.id) - Number(b.id) || String(a.type).localeCompare(String(b.type));
  });

  return {
    tab,
    ...tiles(paginate(filtered, url.searchParams.get('page'), 40)),
    baseUrl: `${url.pathname}${url.search}`,
    filters: { q, type, table, sort },
    facets: {
      types: [...new Set(items.map((item) => item.type).filter(Boolean))].sort() as string[],
      tables: [...new Set(sourceItems.map((item) => item.sourceTable))].sort() as string[]
    },
    totalAll: items.length,
    itemCount: items.length,
    sourceCount: sourceItems.length
  };
});
