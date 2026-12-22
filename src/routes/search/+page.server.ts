import type { PageServerLoad } from './$types';
import { getSearchIndex, search } from '#lib/server/data';
import { paginate } from '#lib/pagination';
import { localizedLoad } from '#lib/server/locale-projection';

export const load: PageServerLoad = localizedLoad(({ url }) => {
  const q = (url.searchParams.get('q') ?? '').trim();
  const type = (url.searchParams.get('type') ?? '').trim();
  const index = getSearchIndex();
  const typeCounts = new Map<string, number>();
  for (const doc of index) typeCounts.set(doc.type, (typeCounts.get(doc.type) ?? 0) + 1);

  const results = q ? search(q, { type: type || undefined, limit: 300 }) : [];
  const page = paginate(results, url.searchParams.get('page'), 30);
  return {
    ...page,
    items: page.items.map(({ type, path, name, snippet, iconSrc }) => ({ type, path, name, snippet, iconSrc })),
    baseUrl: `${url.pathname}${url.search}`,
    filters: { q, type },
    totalIndex: index.length,
    types: [...typeCounts.entries()]
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => a.value.localeCompare(b.value)),
    truncated: results.length >= 300
  };
}, { names: false }); // the results show the words that were searched for
